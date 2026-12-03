import { Archive } from "../../traces/archive.service";
import {
  Component,
  computed,
  ChangeDetectionStrategy,
  signal,
  inject,
  DestroyRef,
  afterNextRender,
} from "@angular/core";
import { UiService } from "../../core/ui/ui.service";

@Component({
  selector: "app-runtime-inspector",
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./inspector.component.html",
})
export class Inspector {
  readonly s = inject(UiService);
  readonly archive = inject(Archive);
  readonly history = signal<number[]>([]);
  readonly waterfall = signal<
    { name: string; start: number; duration: number }[]
  >([]);

  readonly resourceEnd = computed(() =>
    Math.max(1, ...this.waterfall().map((r) => r.start + r.duration)),
  );

  readonly chart = computed(() => {
    const h = this.history();
    const max = Math.max(60, ...h);
    return h
      .map(
        (v, i) =>
          `${(i * 240) / Math.max(1, h.length - 1)},${60 - (v / max) * 58}`,
      )
      .join(" ");
  });

  readonly fps = signal(0);
  readonly frame = signal(0);
  readonly viewport = signal("");
  readonly nodes = signal(0);
  readonly resources = signal(0);
  readonly storage = signal("Unavailable");
  readonly longTasks = signal<number | string>("Unsupported");

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      let id = 0,
        last = performance.now(),
        count = 0;
      let observer: PerformanceObserver | undefined;
      const tick = (now: number) => {
        count++;
        if (now - last >= 1000) {
          const elapsed = now - last;
          this.fps.set(Math.round((count * 1000) / elapsed));
          this.history.update((h) => [...h, this.fps()].slice(-60));
          this.waterfall.set(
            performance
              .getEntriesByType("resource")
              .slice(-30)
              .map((r) => ({
                name: r.name.split("/").pop()?.split("?")[0] || "resource",
                start: r.startTime,
                duration: r.duration,
              })),
          );
          this.frame.set(Math.round((elapsed / count) * 100) / 100);
          this.viewport.set(this.s.viewport());
          this.nodes.set(document.querySelectorAll("*").length);
          this.resources.set(performance.getEntriesByType("resource").length);
          last = now;
          count = 0;
        }
        id = requestAnimationFrame(tick);
      };
      id = requestAnimationFrame(tick);
      if (
        typeof PerformanceObserver !== "undefined" &&
        PerformanceObserver.supportedEntryTypes.includes("longtask")
      ) {
        this.longTasks.set(0);
        observer = new PerformanceObserver((list) =>
          this.longTasks.update((n) => Number(n) + list.getEntries().length),
        );
        observer.observe({ entryTypes: ["longtask"] });
      }
      navigator.storage
        ?.estimate()
        .then((e) =>
          this.storage.set(`${Math.round((e.usage ?? 0) / 1024)} KiB used`),
        )
        .catch(() => this.storage.set("Unavailable"));
      destroy.onDestroy(() => {
        cancelAnimationFrame(id);
        observer?.disconnect();
      });
    });
  }

  exportReport() {
    this.s.downloadJson("portfolio-diagnostics.json", {
      schemaVersion: 2,
      capturedAt: new Date().toISOString(),
      samplingScope: "Inspector open; latest 60 FPS samples and 30 resources",
      network: {
        status: this.archive.status(),
        roundTripMs: this.archive.latency(),
        reconnectAttempts: this.archive.reconnects(),
        messagesSent: this.archive.sent(),
        messagesReceived: this.archive.received(),
      },
      fps: this.fps(),
      history: this.history(),
      waterfall: this.waterfall(),
      frameMs: this.frame(),
      viewport: this.viewport(),
      nodes: this.nodes(),
      resources: this.resources(),
      navigationMs: this.s.navigationTime(),
      storage: this.storage(),
      longTasks: this.longTasks(),
      events: this.s.events(),
    });
    this.s.visit("Diagnostics exported");
  }
}
