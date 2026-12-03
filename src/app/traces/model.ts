import type { ThemeConfig } from "../core/theme/theme-model";

export interface Stroke {
  d: string;
  color: string;
  width: number;
}

export interface GeometryConfig {
  surface: string;
  p: number;
  q: number;
  rotation: number;
  tilt: number;
  zoom: number;
}

export type Payload =
  | { kind: "drawing"; strokes: Stroke[] }
  | { kind: "geometry"; geometry: GeometryConfig }
  | { kind: "theme"; theme: ThemeConfig };

export interface Trace {
  id: string;
  author: string | null;
  payload: Payload;
  parentId: string | null;
  createdAt: string;
}
