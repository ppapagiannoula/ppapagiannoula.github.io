import { Injectable, inject, signal } from "@angular/core";
import { UiService } from "../ui/ui.service";
@Injectable({ providedIn: "root" })
export class DrawingService {
  private readonly ui = inject(UiService);
  readonly strokes = signal<{ d: string; color: string; width: number }[]>(
    this.loadStrokes(),
  );
  readonly pen = signal("#2100ef");
  readonly width = signal(3);
  readonly drawingStatus = signal("");
  private activePointer: number | null = null;

  private loadStrokes(): { d: string; color: string; width: number }[] {
    const value = this.ui.read<unknown>("portfolio-drawing-v5", []);
    return Array.isArray(value)
      ? value.filter(
          (d) =>
            d &&
            typeof d.d === "string" &&
            /^#[0-9a-f]{6}$/i.test(d.color) &&
            Number.isFinite(d.width) &&
            d.width > 0,
        )
      : [];
  }

  finish(event?: PointerEvent) {
    if (
      this.activePointer === null ||
      (event && event.pointerId !== this.activePointer)
    )
      return;
    this.activePointer = null;
    this.saveDrawing();
    this.ui.visit("First drawing");
  }

  saveDrawing() {
    try {
      localStorage.setItem(
        "portfolio-drawing-v5",
        JSON.stringify(this.strokes()),
      );
      this.drawingStatus.set("Saved on this device");
    } catch {
      this.drawingStatus.set("Storage unavailable — export SVG instead");
    }
  }

  undo() {
    this.finish();
    this.strokes.update((a) => a.slice(0, -1));
    this.saveDrawing();
  }

  clearDrawing() {
    this.finish();
    this.strokes.set([]);
    this.saveDrawing();
  }

  exportDrawing() {
    const svg = document.getElementById("drawing-board");
    if (!svg) return;
    const copy = svg.cloneNode(true) as SVGSVGElement;
    copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const url = URL.createObjectURL(
      new Blob([new XMLSerializer().serializeToString(copy)], {
        type: "image/svg+xml",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "my-drawing.svg";
    a.click();
    this.ui.visit("Drawing exported");
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  draw(e: PointerEvent, start: boolean) {
    const svg = e.currentTarget;
    if (!(svg instanceof SVGSVGElement)) return;
    if (
      start
        ? e.button !== 0 || this.activePointer !== null
        : this.activePointer !== e.pointerId
    )
      return;
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      matrix.inverse(),
    );
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
    const x = Math.max(0, Math.min(300, point.x)).toFixed(2);
    const y = Math.max(0, Math.min(180, point.y)).toFixed(2);
    if (start) {
      this.activePointer = e.pointerId;
      try {
        svg.setPointerCapture(e.pointerId);
      } catch {
        // Pointer capture can fail if the pointer is no longer active.
      }
    }
    e.preventDefault();
    this.strokes.update((old) =>
      start
        ? [
            ...old,
            { d: `M${x} ${y} l0.01 0`, color: this.pen(), width: this.width() },
          ]
        : old.map((d, i) =>
            i === old.length - 1 ? { ...d, d: `${d.d} L${x} ${y}` } : d,
          ),
    );
  }
}
