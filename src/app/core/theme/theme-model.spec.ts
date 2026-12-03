import { describe, expect, it } from "vitest";
import { contrast, parseTheme, resolveTheme, palettes } from "./theme-model";

describe("theme configuration", () => {
  it("accepts versioned known themes", () =>
    expect(
      resolveTheme(parseTheme({ version: 1, theme: "mono", accent: "#2100ef" }))
        .accent,
    ).toBe("#2100ef"));
  it("rejects invalid themes and CSS injection", () => {
    for (const value of [
      { version: 2, theme: "mono", accent: "" },
      { version: 1, theme: "__proto__", accent: "" },
      { version: 1, theme: "mono", accent: "url(x)" },
    ])
      expect(() => parseTheme(value)).toThrow();
  });
  it("computes symmetric WCAG contrast", () => {
    expect(contrast("#ffffff", "#000000")).toBe(21);
    expect(contrast("#000000", "#ffffff")).toBe(21);
    expect(contrast("#ffffff", "#ffffff")).toBe(1);
  });
});

it("round trips a full palette", () => {
  const tokens = { ...palettes.candy, background: "#123456" };
  expect(
    resolveTheme(parseTheme({ version: 2, theme: "candy", tokens })),
  ).toEqual(tokens);
});
it("rejects invalid full palettes", () =>
  expect(() =>
    parseTheme({
      version: 2,
      theme: "mono",
      tokens: { ...palettes.mono, text: "url(x)" },
    }),
  ).toThrow());
