import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
} from "@angular/core";
import { UiService } from "../core/ui/ui.service";
import { CircuitEngine } from "./circuit-engine";
import { snapConnection } from "./circuit-model";

@Component({
  selector: "app-contact-circuit",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [CircuitEngine],
  templateUrl: "./contact.component.html",
  styleUrl: "./contact.component.scss",
})
export class ContactCircuit {
  readonly state = inject(UiService);
  readonly channels = [
    { name: "Email", x: 75, color: "var(--circuit-mail)" },
    { name: "GitHub", x: 180, color: "var(--circuit-github)" },
    { name: "LinkedIn", x: 285, color: "var(--circuit-linkedin)" },
  ];
  readonly columns = Array.from({ length: 31 }, (_, i) => 30 + i * 10);
  readonly rows = [
    25, 35, 48, 59, 70, 81, 92, 115, 126, 137, 148, 159, 180, 190,
  ];
  readonly connected = signal([false, false, false]);
  readonly voltage = signal(5);
  readonly resistance = signal(330);
  readonly drag = signal<{
    index: number;
    x: number;
    y: number;
    pointerId: number;
  } | null>(null);
  private readonly engine = inject(CircuitEngine);
  readonly status = this.engine.status.asReadonly();
  readonly result = this.engine.result.asReadonly();
  readonly count = computed(() => this.connected().filter(Boolean).length);

  toggle(i: number) {
    this.set(i, !this.connected()[i]);
  }

  set(i: number, value: boolean) {
    if (!this.channels[i]) return;
    this.connected.update((a) => a.map((v, j) => (j === i ? value : v)));
    this.calculate();
  }

  changeVoltage(event: Event) {
    this.voltage.set(Number((event.target as HTMLInputElement).value));
    this.calculate();
  }

  changeResistance(event: Event) {
    this.resistance.set(Number((event.target as HTMLInputElement).value));
    this.calculate();
  }

  private calculate() {
    this.engine.calculate({
      connected: this.connected(),
      voltage: this.voltage(),
      resistance: this.resistance(),
    });
  }

  cancel(e: PointerEvent) {
    if (this.drag()?.pointerId === e.pointerId) this.drag.set(null);
  }

  point(e: PointerEvent, svg: SVGSVGElement) {
    const matrix = svg.getScreenCTM();
    return matrix
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
      : new DOMPoint();
  }

  start(e: PointerEvent, i: number, board: Element) {
    if (!(board instanceof SVGSVGElement) || this.drag() || e.button !== 0)
      return;
    const svg = board;
    e.preventDefault();
    svg.setPointerCapture(e.pointerId);
    const p = this.point(e, svg);
    this.drag.set({ index: i, x: p.x, y: p.y, pointerId: e.pointerId });
  }

  move(e: PointerEvent, board: Element) {
    if (!(board instanceof SVGSVGElement)) return;
    const svg = board;
    const d = this.drag();
    if (d?.pointerId === e.pointerId) {
      const p = this.point(e, svg);
      this.drag.set({ ...d, x: p.x, y: p.y });
    }
  }

  end(e: PointerEvent, board: Element) {
    if (!(board instanceof SVGSVGElement)) return;
    const svg = board;
    const d = this.drag();
    if (!d || d.pointerId !== e.pointerId) return;
    const p = this.point(e, svg);
    this.drag.set(null);
    this.set(d.index, snapConnection(p, this.channels[d.index].x + 10));
  }

  wire(i: number) {
    const x = this.channels[i].x + 10,
      d = this.drag();
    const end =
      d?.index === i
        ? d
        : this.connected()[i]
          ? { x, y: 159 }
          : { x: x + 23, y: 94 };
    return `M${x} 25 C${x + 48} -4 ${end.x + 28} ${end.y - 35} ${end.x} ${end.y}`;
  }

  endpoint(i: number) {
    const d = this.drag(),
      x = this.channels[i].x + 10;
    return d?.index === i
      ? d
      : this.connected()[i]
        ? { x, y: 159 }
        : { x: x + 23, y: 94 };
  }
}
