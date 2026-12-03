import { Archive } from "../../traces/archive.service";
import { rawGeometry, fitGeometry } from "../geometry-model";
import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  DestroyRef,
  afterNextRender,
  ElementRef,
} from "@angular/core";
import { UiService } from "../../core/ui/ui.service";
@Component({
  selector: "app-math-geometry",
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./geometry.component.html",
})
export class Geometry {
  readonly s = inject(UiService);
  readonly archive = inject(Archive);
  snapshot() {
    return {
      kind: "geometry" as const,
      geometry: {
        surface: this.surface(),
        p: this.p(),
        q: this.q(),
        rotation: this.rotation(),
        tilt: this.tilt(),
        zoom: this.zoom(),
      },
    };
  }

  readonly p = signal(3);
  readonly q = signal(5);
  readonly rotation = signal(30);
  readonly surfaces = [
    "Torus knot",
    "Möbius strip",
    "Torus surface",
    "Lorenz attractor",
  ];
  readonly surface = signal("Torus knot");
  readonly zoom = signal(1);
  readonly tilt = signal(0.5);
  readonly auto = signal(false);
  drag = false;
  private x = 0;
  private y = 0;
  constructor() {
    const g = this.s.read<ReturnType<Geometry["snapshot"]>["geometry"] | null>(
      "traces-geometry",
      null,
    );
    if (g && this.surfaces.includes(g.surface)) {
      this.surface.set(g.surface);
      this.p.set(g.p);
      this.q.set(g.q);
      this.rotation.set(g.rotation);
      this.tilt.set(g.tilt);
      this.zoom.set(g.zoom);
    }

    const el = inject(ElementRef<HTMLElement>);
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      let visible = true;
      const observer =
        typeof IntersectionObserver !== "undefined"
          ? new IntersectionObserver((e) => (visible = e[0].isIntersecting))
          : undefined;
      observer?.observe(el.nativeElement);
      const timer = setInterval(() => {
        if (visible && !document.hidden && this.auto())
          this.rotation.update((a) => (a + 1) % 360);
      }, 40);
      destroy.onDestroy(() => {
        observer?.disconnect();
        clearInterval(timer);
      });
    });
  }
  readonly dropdown = signal(false);
  closeDropdown(e: FocusEvent) {
    if (
      !(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)
    )
      this.dropdown.set(false);
  }
  choose(item: string) {
    this.surface.set(item);
    this.dropdown.set(false);
    this.s.visit("Surface explorer");
  }
  start(e: PointerEvent) {
    this.drag = true;
    this.x = e.clientX;
    this.y = e.clientY;
    (e.currentTarget as SVGElement).setPointerCapture(e.pointerId);
  }
  move(e: PointerEvent) {
    if (!this.drag) return;
    this.rotation.update((a) => (((a + e.clientX - this.x) % 360) + 360) % 360);
    this.tilt.update((a) => a + (e.clientY - this.y) * 0.01);
    this.x = e.clientX;
    this.y = e.clientY;
  }
  reset() {
    this.p.set(3);
    this.q.set(5);
    this.rotation.set(30);
    this.tilt.set(0.5);
    this.zoom.set(1);
    this.auto.set(false);
  }
  readonly raw = computed(() =>
    rawGeometry(
      this.surface(),
      this.p(),
      this.q(),
      this.rotation(),
      this.tilt(),
    ),
  );
  readonly lines = computed(() => fitGeometry(this.raw(), this.zoom()));
}
