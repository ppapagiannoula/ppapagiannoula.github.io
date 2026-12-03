import { spanningTree } from "../spanning-tree";
import { Trace } from "../model";
import {
  resolveTheme,
  parseTheme,
  tokenKeys,
} from "../../core/theme/theme-model";
import { rawGeometry, fitGeometry } from "../../environments/geometry-model";

export interface RenderOptions {
  traces: readonly Trace[];
  zoom: number;
  angle: number;
  pitch: number;
  motion: boolean;
  connections: boolean;
  selectedId?: string;
  owns: (id: string) => boolean;
}
export class TraceRenderer {
  private hits: { f: Trace; x: number; y: number; r: number }[] = [];
  private graphKey = "";
  private edges: [number, number][] = [];
  private cache = new Map<string, Path2D[]>();
  render(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    host: HTMLElement,
    time: number,
    options: RenderOptions,
  ) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      d = Math.min(devicePixelRatio, 2);
    if (
      canvas.width !== Math.round(w * d) ||
      canvas.height !== Math.round(h * d)
    ) {
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(h * d);
    }
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const css = getComputedStyle(host);
    const ink = css.getPropertyValue("--ink").trim() || "#111";
    const accent = css.getPropertyValue("--accent").trim() || ink;
    const list = [...options.traces].reverse();
    const ids = new Set(list.map((f) => f.id));
    for (const id of this.cache.keys()) if (!ids.has(id)) this.cache.delete(id);
    const scale =
      (Math.min(w, h) * 0.23 * options.zoom) /
      Math.max(1, Math.sqrt(list.length / 8));
    const t = options.motion ? time / 1000 : 0;
    const points = list.map((f, i) => {
      const r = 1.4 * Math.sqrt(i + 1),
        a = i * 2.399963;
      const x = r * Math.cos(a),
        z = r * Math.sin(a),
        y = Math.sin(i * 1.7) * 1.5 + Math.sin(t + i) * 0.12;
      const yaw = options.angle + (options.motion ? t * 0.025 : 0);
      const xx = x * Math.cos(yaw) - z * Math.sin(yaw),
        zz = x * Math.sin(yaw) + z * Math.cos(yaw);
      const yy = y * Math.cos(options.pitch) - zz * Math.sin(options.pitch),
        depth = y * Math.sin(options.pitch) + zz * Math.cos(options.pitch);
      const k = 8 / Math.max(3, 10 + depth);
      return {
        f,
        x: w / 2 + xx * scale * k,
        y: h / 2 + yy * scale * k,
        k,
        depth,
        world: [x, Math.sin(i * 1.7) * 1.5, z],
      };
    });
    const key = list.map((f) => f.id).join(",");
    if (key !== this.graphKey) {
      this.graphKey = key;
      this.edges = spanningTree(points.map((p) => p.world));
    }
    if (options.connections) {
      ctx.strokeStyle = accent;
      for (const [i, j] of this.edges) {
        const p = points[i],
          q = points[j];
        ctx.globalAlpha =
          options.selectedId === p.f.id || options.selectedId === q.f.id
            ? 0.8
            : 0.25;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(q.x, q.y);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    this.hits = [];
    let binPosition: { x: number; y: number } | null = null;
    for (const p of [...points].sort((a, b) => b.depth - a.depth)) {
      const r = Math.max(15, Math.min(85, scale * p.k * 0.42));
      if (p.x + r < 0 || p.x - r > w || p.y + r < 0 || p.y - r > h) continue;
      this.hits.push({ f: p.f, x: p.x, y: p.y, r });
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1;
      const payload = p.f.payload;
      if (payload.kind === "theme") {
        try {
          const palette = resolveTheme(parseTheme(payload.theme));
          const colors = tokenKeys.map((key) => palette[key]);
          colors.forEach((c, i) => {
            ctx.fillStyle = c;
            ctx.fillRect(
              -r * 0.8 + (i * r * 1.6) / colors.length,
              -r * 0.55,
              (r * 1.6) / colors.length,
              r * 1.1,
            );
          });
          ctx.strokeStyle = ink;
          ctx.globalAlpha = 0.35;
          ctx.strokeRect(-r * 0.8, -r * 0.55, r * 1.6, r * 1.1);
          ctx.globalAlpha = 1;
        } catch {
          // Skip malformed legacy theme payloads without stopping the render loop.
        }
      } else if (payload.kind === "drawing") {
        ctx.scale((r * 0.8) / 150, (r * 0.8) / 150);
        ctx.translate(-150, -90);
        let paths = this.cache.get(p.f.id);
        if (!paths) {
          paths = payload.strokes.map((s) => new Path2D(s.d));
          this.cache.set(p.f.id, paths);
        }
        payload.strokes.forEach((s, i) => {
          ctx.strokeStyle = s.color;
          ctx.lineWidth = s.width;
          ctx.lineCap = "round";
          ctx.stroke(paths![i]);
        });
      } else {
        const g = payload.geometry;
        let paths = this.cache.get(p.f.id);
        if (!paths) {
          paths = fitGeometry(
            rawGeometry(g.surface, g.p, g.q, g.rotation, g.tilt),
            g.zoom,
          ).map((line) => new Path2D(line));
          this.cache.set(p.f.id, paths);
        }
        ctx.rotate(Math.sin(t * 0.3) * 0.15);
        ctx.scale((r * 0.8) / 220, (r * 0.8) / 220);
        ctx.translate(-220, -175);
        ctx.lineWidth = 2;
        for (const path of paths) ctx.stroke(path);
      }
      ctx.restore();
      ctx.fillStyle = ink;
      ctx.font = "10px monospace";
      ctx.textAlign = "center";
      ctx.fillText(p.f.author || "Somebody", p.x, p.y + r + 12);
      if (options.selectedId === p.f.id) {
        ctx.strokeStyle = accent;
        ctx.strokeRect(p.x - r, p.y - r, r * 2, r * 2);
        if (options.owns(p.f.id))
          binPosition = {
            x: Math.max(0, Math.min(w - 28, p.x + r - 28)),
            y: Math.max(0, Math.min(h - 28, p.y - r)),
          };
      }
    }

    return binPosition;
  }
  hit(x: number, y: number) {
    return [...this.hits]
      .reverse()
      .find((p) => Math.abs(p.x - x) <= p.r && Math.abs(p.y - y) <= p.r)?.f;
  }
}
