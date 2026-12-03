import { Injectable, computed, signal } from "@angular/core";
import {
  contrast,
  isThemeId,
  palettes,
  parseTheme,
  ThemeId,
  validAccent,
  resolveTheme,
  TokenKey,
  validColor,
  tokenKeys,
} from "./theme-model";

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

@Injectable({ providedIn: "root" })
export class ThemeService {
  private readonly config = signal(this.initialConfig());
  readonly theme = computed(() => this.config().theme);
  readonly accent = computed(() => this.tokens().accent);
  readonly tokens = computed(() => resolveTheme(this.config()));
  readonly contrast = computed(() => contrast(this.tokens().accent, "#ffffff"));
  readonly accentContrast = computed(() =>
    contrast(this.tokens().accent, this.tokens().surface),
  );
  readonly textContrast = computed(() =>
    contrast(this.tokens().text, this.tokens().surface),
  );
  readonly barText = computed(() =>
    contrast(this.tokens().accent, "#ffffff") >=
    contrast(this.tokens().accent, "#000000")
      ? "#ffffff"
      : "#000000",
  );
  readonly checks = computed(() => {
    const t = this.tokens();
    return (["surface", "background", "highlight", "secondary"] as const).map(
      (key) => ({ key, ratio: contrast(t.text, t[key]) }),
    );
  });

  private initialConfig() {
    try {
      return parseTheme(read("portfolio-theme-v2"));
    } catch {
      return parseTheme({
        version: 1,
        theme: this.initialTheme(),
        accent: this.initialAccent(),
      });
    }
  }

  readonly status = signal("");

  private initialTheme(): ThemeId {
    const v = read("portfolio-skin-v5");
    return isThemeId(v) ? v : "mono";
  }

  private initialAccent(): string {
    const v = read("portfolio-accent");
    return validAccent(v) ? v : "";
  }

  private apply(value: unknown) {
    const config = parseTheme(value);
    this.config.set(config);
    try {
      localStorage.setItem("portfolio-theme-v2", JSON.stringify(config));
      localStorage.setItem("portfolio-skin-v5", JSON.stringify(config.theme));
      localStorage.setItem(
        "portfolio-accent",
        JSON.stringify(resolveTheme(config).accent),
      );
    } catch {
      this.status.set("Theme applied for this session; storage unavailable.");
    }
  }

  setTheme(theme: string) {
    if (isThemeId(theme)) this.apply({ version: 1, theme, accent: "" });
  }

  setAccent(accent: string) {
    if (validColor(accent)) this.setToken("accent", accent);
    else if (accent === "")
      this.setToken("accent", palettes[this.theme()].accent);
  }

  setToken(key: TokenKey, color: string) {
    if (tokenKeys.includes(key) && validColor(color))
      this.apply({
        version: 2,
        theme: this.theme(),
        tokens: { ...this.tokens(), [key]: color },
      });
  }

  exportConfig() {
    return {
      version: 2 as const,
      theme: this.theme(),
      tokens: { ...this.tokens() },
    };
  }

  async importFile(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      if (file.size > 8192) throw new Error("Theme exceeds 8 KiB");
      this.apply(JSON.parse(await file.text()));
      this.status.set("Theme imported");
    } catch {
      this.status.set("Invalid theme file — no changes applied");
    } finally {
      input.value = "";
    }
  }
}
