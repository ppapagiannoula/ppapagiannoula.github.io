import { TraceRenderer } from "../renderer/trace-renderer";
import {
  Component,
  inject,
  signal,
  afterNextRender,
  DestroyRef,
  ElementRef,
  viewChild,
  ChangeDetectionStrategy,
} from "@angular/core";
import { Archive } from "../archive.service";
import { Trace } from "../model";
@Component({
  selector: "app-traces-world",
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "./world.component.scss",
  templateUrl: "./world.component.html",
})
export class Traces {
  readonly a = inject(Archive);
  private readonly canvasRef =
    viewChild.required<ElementRef<HTMLCanvasElement>>("archiveCanvas");
  private readonly binRef =
    viewChild.required<ElementRef<HTMLButtonElement>>("deleteBin");
  readonly grid = signal(true);
  readonly connections = signal(true);
  readonly motion = signal(
    !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  readonly selected = signal<Trace | null>(null);
  angle = 0;
  pitch = 0;
  zoom = 1;
  drag = false;
  private x = 0;
  private y = 0;
  private moved = false;
  private readonly renderer = new TraceRenderer();
  constructor() {
    const el = inject(ElementRef<HTMLElement>);
    const destroy = inject(DestroyRef);
    this.a.start();
    afterNextRender(() => {
      const canvas = this.canvasRef().nativeElement;
      const bin = this.binRef().nativeElement;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      let raf = 0;
      const frame = (time: number) => {
        const binPosition = this.renderer.render(
          canvas,
          ctx,
          el.nativeElement,
          time,
          {
            traces: this.a.traces(),
            zoom: this.zoom,
            angle: this.angle,
            pitch: this.pitch,
            motion: this.motion(),
            connections: this.connections(),
            selectedId: this.selected()?.id,
            owns: (id) => this.a.owns(id),
          },
        );
        if (bin) {
          bin.hidden = !binPosition;
          if (binPosition) {
            bin.style.left = binPosition.x + "px";
            bin.style.top = binPosition.y + "px";
          }
        }
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
      destroy.onDestroy(() => cancelAnimationFrame(raf));
    });
    destroy.onDestroy(() => this.a.stop());
  }
  readonly deleting = signal(false);
  private deleteTarget: string | null = null;
  openDelete(dialog: HTMLDialogElement) {
    const f = this.selected();
    if (!f || !this.a.owns(f.id) || dialog.open) return;
    this.deleteTarget = f.id;
    this.a.error.set("");
    dialog.showModal();
  }
  cancelDelete(event: Event, dialog: HTMLDialogElement) {
    event.preventDefault();
    if (!this.deleting()) dialog.close();
  }
  keyboardBackdrop(event: Event, dialog: HTMLDialogElement) {
    if (event.target === dialog && !this.deleting()) {
      event.preventDefault();
      dialog.close();
    }
  }
  backdropDelete(event: MouseEvent, dialog: HTMLDialogElement) {
    if (event.target !== dialog || this.deleting()) return;
    const r = dialog.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      dialog.close();
  }
  async confirmDelete(dialog: HTMLDialogElement) {
    const id = this.deleteTarget;
    if (!id || this.deleting()) return;
    this.deleting.set(true);
    try {
      if (await this.a.remove(id)) {
        if (this.selected()?.id === id) this.selected.set(null);
        dialog.close();
      }
    } finally {
      this.deleting.set(false);
    }
  }
  select(f: Trace) {
    this.selected.set(this.selected()?.id === f.id ? null : f);
  }
  down(e: PointerEvent) {
    this.drag = true;
    this.moved = false;
    this.x = e.clientX;
    this.y = e.clientY;
    (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);
  }
  move(e: PointerEvent) {
    if (!this.drag) return;
    const dx = e.clientX - this.x,
      dy = e.clientY - this.y;
    this.moved ||= Math.abs(dx) + Math.abs(dy) > 2;
    this.angle += dx * 0.008;
    this.pitch = Math.max(-1, Math.min(1, this.pitch + dy * 0.008));
    this.x = e.clientX;
    this.y = e.clientY;
  }
  up(e: PointerEvent) {
    this.drag = false;
    if (this.moved) return;
    const r = (e.currentTarget as HTMLCanvasElement).getBoundingClientRect();
    const hit = this.renderer.hit(e.clientX - r.left, e.clientY - r.top);
    if (hit) this.select(hit);
    else this.selected.set(null);
  }
  wheel(e: WheelEvent) {
    e.preventDefault();
    this.zoom = Math.max(
      0.15,
      Math.min(3, this.zoom * Math.exp(-e.deltaY * 0.001)),
    );
  }
}
