import { ThemeService } from "../theme/theme.service";
import { Injectable, signal, computed, inject } from "@angular/core";

@Injectable({ providedIn: "root" })
export class UiService {
  readonly themes = inject(ThemeService);
  readonly theme = this.themes.theme;
  readonly events = signal<{ time: string; name: string }[]>([]);
  readonly tool = signal(false);
  readonly mode = signal("draw");
  readonly collapsed = signal<string[]>([]);

  toggle(id: string) {
    this.collapsed.update((a) =>
      a.includes(id) ? a.filter((x) => x !== id) : [...a, id],
    );
  }

  readonly copied = signal(false);
  async copyEmail() {
    try {
      await navigator.clipboard.writeText("pparaskevi16@gmail.com");
      this.copied.set(true);
    } catch {
      this.copied.set(false);
    }
  }

  visit(name: string) {
    this.events.update((a) =>
      [{ time: new Date().toLocaleTimeString(), name }, ...a].slice(0, 50),
    );
  }

  navigationTime() {
    return Math.round(
      performance.getEntriesByType("navigation")[0]?.duration ?? 0,
    );
  }

  viewport() {
    return `${window.innerWidth} × ${window.innerHeight}`;
  }

  read<T>(key: string, fallback: T): T {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback;
    } catch {
      return fallback;
    }
  }

  save(key: string, value: unknown) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage may be unavailable; retain the in-memory state.
    }
  }

  setTheme(value: string) {
    this.themes.setTheme(value);
    this.visit("Theme selected: " + value);
  }
  downloadJson(name: string, data: unknown) {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  readonly active = signal("woohp");
  readonly projects = [
    {
      id: "woohp",
      number: "01",
      name: "WOOHP Compact",
      category: "Embedded",
      stack: "C++ / PlatformIO / ESP32-S3",
      description:
        "A physical compact inspired by Totally Spies, combining custom ESP32-S3 firmware, a circular touchscreen, motion sensing, wireless connectivity and a 3D-printed enclosure.",
      repo: "https://github.com/ppapagiannoula/whoop-compact",
      site: null,
    },
    {
      id: "twin",
      number: "02",
      name: "WOOHP Digital Twin",
      category: "Graphics",
      stack: "Three.js / JavaScript / Vite",
      description:
        "An interactive browser recreation of the physical device, with a 3D assembly, simulated hardware, touch navigation and firmware-inspired applications.",
      repo: "https://github.com/ppapagiannoula/woohp-3d",
      site: "https://ppapagiannoula.github.io/woohp-3d/",
    },
    {
      id: "cd",
      number: "03",
      name: "CD Player",
      category: "Graphics",
      stack: "Three.js / GSAP / Web Audio API",
      description:
        "An interactive portable CD player with 2D line art and 3D rendering, animated disc insertion and lid, local audio and direct audio URLs, ten-band equalizer, frequency visualization and sound presets.",
      repo: "https://github.com/ppapagiannoula/cd-player",
      site: "https://ppapagiannoula.github.io/cd-player/",
    },
    {
      id: "play-core",
      number: "04",
      name: "PLAY//CORE",
      category: "Interactive Experience",
      stack: "Angular / Three.js / TypeScript / Kotlin",
      description:
        "An early-2000s game console brought to life as an interactive browser-based operating system, featuring a 3D console environment, game library, original mini-games, achievements and a native Android companion with phone connectivity.",
      repo: "https://github.com/ppapagiannoula/play-core",
      site: "https://ppapagiannoula.github.io/play-core/",
    },
  ];
  readonly selected = computed(() =>
    this.projects.find((p) => p.id === this.active())!,
  );

  choose(id: string) {
    this.active.set(id);
  }

  numeric(event: Event) {
    return Number((event.target as HTMLInputElement).value);
  }
}
