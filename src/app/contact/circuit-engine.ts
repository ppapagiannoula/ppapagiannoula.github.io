import { Injectable, signal, inject, DestroyRef } from "@angular/core";
import { UiService } from "../core/ui/ui.service";

export interface CircuitInput {
  connected: boolean[];
  voltage: number;
  resistance: number;
}
export interface CircuitResult {
  currents: number[];
  total: number;
  power: number;
}
interface Reply {
  id: number;
  result?: CircuitResult;
  error?: string;
  executionMs?: number;
}

@Injectable()
export class CircuitEngine {
  private readonly state = inject(UiService);
  readonly status = signal("Connect a wire to start Python");
  readonly result = signal<CircuitResult | null>(null);
  private worker?: Worker;
  private id = 0;
  private timeout?: ReturnType<typeof setTimeout>;
  private pending?: CircuitInput;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.dispose());
  }

  private dispose() {
    clearTimeout(this.timeout);
    this.worker?.terminate();
    this.worker = undefined;
  }

  private fail(message: string) {
    this.dispose();
    this.result.set(null);
    this.status.set(message);
  }

  calculate(payload: CircuitInput) {
    const id = ++this.id;
    this.pending = payload;
    this.result.set(null);
    clearTimeout(this.timeout);
    if (!payload.connected.some(Boolean)) {
      this.result.set({ currents: [0, 0, 0], total: 0, power: 0 });
      this.status.set("Open circuits");
      return;
    }
    this.status.set("Python / calculating…");
    try {
      if (!this.worker) {
        const worker = new Worker(
          new URL("circuit/worker.js", document.baseURI),
        );
        this.worker = worker;
        worker.onmessage = ({ data }: MessageEvent<Reply>) => {
          if (worker !== this.worker || data.id !== this.id) return;
          clearTimeout(this.timeout);
          if (!data.result || data.error) {
            this.fail("Python unavailable — retry a connection");
            return;
          }
          this.result.set(data.result);
          if (typeof data.executionMs === "number")
            this.state.visit(
              `Python solver: ${data.executionMs.toFixed(2)} ms`,
            );
          this.status.set("Python / calculation complete");
          if (
            this.pending?.connected.every(Boolean) &&
            data.result.currents.every((v) => v > 0)
          )
            this.state.visit("Circuit Complete");
        };
        worker.onerror = () => {
          if (worker === this.worker) this.fail("Python worker unavailable");
        };
      }
      this.worker.postMessage({ id, payload });
      this.timeout = setTimeout(
        () => this.fail("Python loading timed out — retry a connection"),
        45000,
      );
    } catch {
      this.fail("Python worker unavailable");
    }
  }
}
