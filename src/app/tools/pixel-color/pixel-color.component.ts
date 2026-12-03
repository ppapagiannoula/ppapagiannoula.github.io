import {
  Component,
  ChangeDetectionStrategy,
  input,
  output,
  signal,
  computed,
} from "@angular/core";

@Component({
  selector: "app-pixel-color",
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./pixel-color.component.html",
})
export class PixelColor {
  readonly label = input("ink");
  readonly value = input.required<string>();
  readonly changed = output<string>();
  readonly open = signal(false);
  private readonly eyeDropper = (
    globalThis as typeof globalThis & {
      EyeDropper?: new () => { open(): Promise<{ sRGBHex: string }> };
    }
  ).EyeDropper;
  readonly samplingSupported = !!this.eyeDropper;
  private sampling = false;
  async sample() {
    if (!this.eyeDropper || this.sampling) return;
    this.sampling = true;
    try {
      const result = await new this.eyeDropper().open();
      if (/^#[0-9a-f]{6}$/i.test(result.sRGBHex)) {
        this.sync(result.sRGBHex);
        this.changed.emit(result.sRGBHex);
      }
    } catch {
      // Native screen sampling may be cancelled; preserve the current colour.
    } finally {
      this.sampling = false;
    }
  }
  readonly hue = signal(0);
  readonly sat = signal(0);
  readonly light = signal(0);
  readonly colors = computed(() =>
    Array.from({ length: 256 }, (_, i) =>
      this.rgb((i % 16) / 15, 1 - Math.floor(i / 16) / 15),
    ),
  );
  rgb(s: number, v: number) {
    const h = this.hue() / 60;
    const f = (n: number) => {
      const k = (n + h) % 6;
      return Math.round(255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1))))
        .toString(16)
        .padStart(2, "0");
    };
    return "#" + f(5) + f(3) + f(1);
  }
  sync(c: string) {
    const [r, g, b] = [1, 3, 5].map(
      (i) => parseInt(c.slice(i, i + 2), 16) / 255,
    );
    const v = Math.max(r, g, b),
      d = v - Math.min(r, g, b);
    this.light.set(v);
    this.sat.set(v ? d / v : 0);
    this.hue.set(
      d
        ? (60 *
            (v === r
              ? (g - b) / d
              : v === g
                ? 2 + (b - r) / d
                : 4 + (r - g) / d) +
            360) %
            360
        : 0,
    );
  }
  toggle() {
    if (!this.open()) this.sync(this.value());
    this.open.update((v) => !v);
  }
  emit() {
    this.changed.emit(this.rgb(this.sat(), this.light()));
  }
  down(e: PointerEvent) {
    if (e.button !== 0) return;
    const el = e.currentTarget as HTMLElement;
    e.preventDefault();
    el.focus({ preventScroll: true });
    this.pick(e);
    el.setPointerCapture(e.pointerId);
  }
  move(e: PointerEvent) {
    const el = e.currentTarget as HTMLElement;
    if (!el.hasPointerCapture(e.pointerId)) return;
    this.pick(e);
  }
  private pick(e: PointerEvent) {
    const el = e.currentTarget as HTMLElement;
    const r = el.getBoundingClientRect();
    this.sat.set(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)));
    this.light.set(
      Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height)),
    );
    this.emit();
  }
  keys(e: KeyboardEvent) {
    const dx = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0,
      dy = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0;
    if (!dx && !dy) return;
    e.preventDefault();
    this.sat.update((v) => Math.max(0, Math.min(1, v + dx / 15)));
    this.light.update((v) => Math.max(0, Math.min(1, v + dy / 15)));
    this.emit();
  }
  setHue(e: Event) {
    this.hue.set(Number((e.target as HTMLInputElement).value));
    this.emit();
  }
  hex(e: Event) {
    const el = e.target as HTMLInputElement;
    if (/^#[0-9a-f]{6}$/i.test(el.value)) {
      this.sync(el.value);
      this.changed.emit(el.value);
    } else el.value = this.value();
  }
  outside(e: FocusEvent) {
    if (this.sampling || e.relatedTarget === null) return;
    if (
      !(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)
    )
      this.open.set(false);
  }
}
