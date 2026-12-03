import { Injectable, signal, inject } from "@angular/core";
import { UiService } from "../core/ui/ui.service";
import { Trace, Payload } from "./model";

@Injectable({ providedIn: "root" })
export class Archive {
  private readonly state = inject(UiService);
  readonly traces = signal<Trace[]>([]);
  readonly status = signal("Offline");
  readonly draft = signal<Payload | null>(null);
  private readonly owners = signal(this.readOwners());

  private readOwners(): Record<string, string> {
    const value = this.state.read<unknown>("trace-owners-v1", {});
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value).filter(
        ([id, token]) =>
          /^[0-9a-f-]{36}$/i.test(id) &&
          typeof token === "string" &&
          /^[0-9a-f]{64}$/.test(token),
      ),
    );
  }

  owns(id: string) {
    return /^[0-9a-f]{64}$/.test(this.owners()?.[id] || "");
  }

  async remove(id: string) {
    this.error.set("");
    if (!this.owns(id)) return false;
    try {
      const base = await this.config();
      const r = await fetch(base + "/traces/" + encodeURIComponent(id), {
        method: "DELETE",
        headers: { Authorization: "Bearer " + this.owners()[id] },
        signal: AbortSignal.timeout(12000),
      });
      if (!r.ok)
        throw Error(
          r.status === 403
            ? "This browser does not have permission to delete this trace."
            : r.status === 429
              ? "Too many requests. Wait a minute and retry."
              : "Deletion could not be confirmed.",
        );
      this.refreshSequence++;
      this.traces.update((list) => list.filter((f) => f.id !== id));
      if (this.active)
        void this.refresh().catch(() => this.status.set("Sync failed"));
      const next = { ...this.readOwners(), ...this.owners() };
      delete next[id];
      this.owners.set(next);
      this.state.save("trace-owners-v1", next);
      this.state.visit("Trace deleted");
      return true;
    } catch (e) {
      this.error.set(
        e instanceof Error && !(e instanceof TypeError)
          ? e.message
          : "Could not confirm deletion. Check the connection and retry.",
      );
      return false;
    }
  }
  readonly busy = signal(false);
  readonly error = signal("");
  readonly latency = signal<number | null>(null);
  readonly reconnects = signal(0);
  readonly sent = signal(0);
  readonly received = signal(0);
  private pingTimer?: ReturnType<typeof setInterval>;
  private pingAt = 0;
  private base = "";
  private socket?: WebSocket;
  private timer?: ReturnType<typeof setTimeout>;
  private active = false;
  private generation = 0;
  private attempt = 0;

  async config() {
    if (this.base) return this.base;
    const r = await fetch(new URL("traces-config.json", document.baseURI), {
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw Error("Archive configuration unavailable");
    const c = await r.json();
    if (typeof c.api !== "string" || !c.api.trim())
      throw Error("The public archive is not configured yet.");
    const u = new URL(c.api, document.baseURI);
    if (
      !["https:", "http:"].includes(u.protocol) ||
      u.username ||
      u.password ||
      u.search ||
      u.hash ||
      (location.protocol === "https:" && u.protocol !== "https:")
    )
      throw Error("Invalid API");
    const base = u.href.replace(/\/$/, "");
    const health = await fetch(base + "/health", {
      signal: AbortSignal.timeout(10000),
    });
    if (!health.ok || (await health.json()).version !== 2)
      throw Error("Incompatible archive API. Rebuild and restart the backend.");
    this.base = base;
    return this.base;
  }

  open(payload: Payload) {
    this.draft.set(structuredClone(payload));
    this.error.set("");
  }

  async publish(author: string) {
    const payload = this.draft();
    if (!payload || this.busy()) return;
    this.busy.set(true);
    this.error.set("");
    try {
      const base = await this.config();
      const r = await fetch(base + "/traces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payload,
          author: author.trim() || null,
          parentId: null,
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (!r.ok)
        throw Error(
          r.status >= 500
            ? "Archive temporarily unavailable. Please try again later."
            : r.status === 429
              ? "Too many submissions. Wait a minute before retrying."
              : "Publication rejected (" + r.status + ").",
        );
      const f: Trace & { ownerToken: string } = await r.json();
      if (!f.id || !/^[0-9a-f]{64}$/.test(f.ownerToken || "")) {
        throw Error(
          "Publication returned no deletion key. Check the backend before publishing again.",
        );
      }
      this.owners.update((old) => ({
        ...this.readOwners(),
        ...old,
        [f.id]: f.ownerToken,
      }));
      this.state.save("trace-owners-v1", this.owners());
      if (this.readOwners()[f.id] !== f.ownerToken)
        this.error.set(
          "Deletion key could not be saved permanently. Keep this tab open to delete your trace.",
        );
      this.draft.set(null);
      if (this.active)
        void this.refresh().catch(() => this.status.set("Sync failed"));
      this.state.visit("Trace published");
      if (location.pathname !== "/traces") {
        history.pushState(null, "", "/traces");
        window.dispatchEvent(new PopStateEvent("popstate"));
      }
    } catch (e) {
      this.error.set(
        e instanceof TypeError ||
          (e instanceof DOMException && e.name === "TimeoutError")
          ? "Cannot reach the archive. Check that the backend is running, then retry. Publication could not be confirmed."
          : e instanceof Error
            ? e.message
            : "Archive unavailable",
      );
    } finally {
      this.busy.set(false);
    }
  }

  private refreshSequence = 0;

  async refresh() {
    const generation = this.generation;
    const sequence = ++this.refreshSequence;
    const base = await this.config();
    const r = await fetch(base + "/traces", {
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw Error("Archive unavailable");
    const traces: Trace[] = await r.json();
    if (
      !this.active ||
      generation !== this.generation ||
      sequence !== this.refreshSequence
    )
      return;
    this.traces.set(traces);
    this.status.set("Live");
  }

  start() {
    if (this.active) return;
    this.active = true;
    void this.connect(++this.generation);
  }

  stop() {
    this.active = false;
    this.generation++;
    clearTimeout(this.timer);
    clearInterval(this.pingTimer);
    this.latency.set(null);
    this.socket?.close();
    this.socket = undefined;
    this.status.set("Offline");
  }

  private async connect(g: number) {
    if (!this.active || g !== this.generation) return;
    try {
      const base = await this.config();
      if (!this.active || g !== this.generation) return;
      const u = new URL(base + "/events");
      u.protocol = u.protocol === "https:" ? "wss:" : "ws:";
      const ws = new WebSocket(u);
      this.socket = ws;
      ws.onopen = () => {
        if (g !== this.generation) return;
        const ping = () => {
          if (ws.readyState === WebSocket.OPEN) {
            this.pingAt = performance.now();
            ws.send("ping");
            this.sent.update((n) => n + 1);
          }
        };
        ping();
        this.pingTimer = setInterval(ping, 5000);
        this.attempt = 0;
        this.status.set("Live");
        this.state.visit("Archive connected");
        void this.refresh().catch(() => this.status.set("Sync failed"));
      };
      ws.onmessage = (event) => {
        if (g !== this.generation) return;
        this.received.update((n) => n + 1);
        if (event.data === "pong") {
          this.latency.set(Math.round(performance.now() - this.pingAt));
          return;
        }
        void this.refresh().catch(() => this.status.set("Sync failed"));
      };
      ws.onerror = () => ws.close();
      ws.onclose = () => {
        if (g === this.generation) {
          clearInterval(this.pingTimer);
          this.latency.set(null);
          this.retry(g);
        }
      };
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : "Archive unavailable");
      this.retry(g);
    }
  }

  private retry(g: number) {
    if (!this.active || g !== this.generation) return;
    this.status.set("Reconnecting");
    this.reconnects.update((n) => n + 1);
    this.timer = setTimeout(
      () => void this.connect(g),
      Math.min(30000, 1000 * 2 ** Math.min(this.attempt++, 5)),
    );
  }
}
