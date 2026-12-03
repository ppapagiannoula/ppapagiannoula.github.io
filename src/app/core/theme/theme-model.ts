export const palettes = {
  mono: {
    surface: "#ffffff",
    text: "#111111",
    accent: "#111111",
    background: "#e7e7e7",
    highlight: "#ffffff",
    secondary: "#dddddd",
  },
  candy: {
    surface: "#fff2fb",
    text: "#401039",
    accent: "#a30065",
    background: "#b9deff",
    highlight: "#ffda00",
    secondary: "#ff8fd3",
  },
  electric: {
    surface: "#ffffff",
    text: "#111111",
    accent: "#2100ef",
    background: "#e7e4ff",
    highlight: "#e0ff00",
    secondary: "#c6baff",
  },
} as const;
export type ThemeId = keyof typeof palettes;
export const tokenKeys = [
  "accent",
  "background",
  "surface",
  "highlight",
  "secondary",
  "text",
] as const;
export type TokenKey = (typeof tokenKeys)[number];
export type Tokens = Record<TokenKey, string>;
export type ThemeConfig =
  | { version: 1; theme: ThemeId; accent: string }
  | { version: 2; theme: ThemeId; tokens: Tokens };
export function resolveTheme(config: ThemeConfig): Tokens {
  return config.version === 2
    ? { ...config.tokens }
    : {
        ...palettes[config.theme],
        accent: config.accent || palettes[config.theme].accent,
      };
}
export function validColor(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}
export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && Object.hasOwn(palettes, value);
}
export function validAccent(value: unknown): value is string {
  return (
    typeof value === "string" && (value === "" || /^#[0-9a-f]{6}$/i.test(value))
  );
}
export function parseTheme(value: unknown): ThemeConfig {
  if (!value || typeof value !== "object")
    throw new Error("Invalid theme object");
  const v = value as Record<string, unknown>;
  if (v["version"] === 2 && isThemeId(v["theme"])) {
    const t = v["tokens"];
    if (
      !t ||
      typeof t !== "object" ||
      Object.keys(t).length !== tokenKeys.length
    )
      throw new Error("Invalid palette");
    const tokens = {} as Tokens;
    for (const key of tokenKeys) {
      const color = (t as Record<string, unknown>)[key];
      if (!validColor(color)) throw new Error("Invalid colour");
      tokens[key] = color.toLowerCase();
    }
    return { version: 2, theme: v["theme"], tokens };
  }
  if (v["version"] !== 1 || !isThemeId(v["theme"]) || !validAccent(v["accent"]))
    throw new Error("Invalid theme schema");
  return { version: 1, theme: v["theme"], accent: v["accent"] };
}
export function contrast(a: string, b: string): number {
  const luminance = (hex: string) =>
    [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
