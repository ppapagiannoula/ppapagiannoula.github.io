import { describe, expect, it } from "vitest";
import { rawGeometry, fitGeometry } from "./geometry-model";

describe("geometry projection", () => {
  for (const surface of [
    "Torus knot",
    "Möbius strip",
    "Torus surface",
    "Lorenz attractor",
  ]) {
    it(`fits ${surface} at maximum zoom and rotation`, () => {
      for (const angle of [0, 30, 90, 180, 270, 359]) {
        const paths = fitGeometry(rawGeometry(surface, 3, 5, angle, 0.5), 1.5);
        expect(paths.length).toBeGreaterThan(0);
        for (const path of paths)
          for (const m of path.matchAll(/[ML]([^ ,]+),([^ ]+)/g)) {
            const x = Number(m[1]),
              y = Number(m[2]);
            if (!(x >= 11.99 && x <= 428.01 && y >= 11.99 && y <= 338.01))
              throw new Error(`Out of bounds: ${x}, ${y}`);
          }
      }
    });
  }
});
