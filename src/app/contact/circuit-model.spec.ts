import { describe, expect, it } from "vitest";
import { snapConnection } from "./circuit-model";

describe("breadboard snapping", () => {
  it("accepts matching pin and rejects wrong pin or distant drop", () => {
    expect(snapConnection({ x: 85, y: 159 }, 85)).toBe(true);
    expect(snapConnection({ x: 190, y: 159 }, 85)).toBe(false);
    expect(snapConnection({ x: 85, y: 181 }, 85)).toBe(false);
  });
});
