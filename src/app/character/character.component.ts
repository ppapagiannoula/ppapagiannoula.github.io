import { SoundService } from "../core/audio/sound.service";
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from "@angular/core";
import { UiService } from "../core/ui/ui.service";

@Component({
  selector: "app-desk-character",
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./character.component.html",
  styleUrl: "./character.component.scss",
})
export class DeskCharacter {
  private readonly sound = inject(SoundService);
  private readonly state = inject(UiService);
  readonly activity = signal<
    "work" | "look" | "debug" | "sleep" | "coffee" | "cloud"
  >("work");
  readonly outfit = signal(this.savedOutfit());
  readonly colors = Array.from(
    { length: 6 },
    (_, i) => `var(--shirt-${i + 1})`,
  );
  private clicks: number[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    this.idle();
  }

  private idle() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.activity.set("sleep"), 20000);
  }

  interact(action: "look" | "debug" | "coffee" = "look") {
    if (this.activity() === "cloud") return;
    this.sound.play(action === "look" ? "work" : action);
    const now = performance.now();
    this.clicks = this.clicks.filter((t) => now - t < 2500);
    this.clicks.push(now);
    clearTimeout(this.timer);

    if (this.clicks.length >= 8) {
      this.clicks = [];
      this.activity.set("cloud");
      this.state.visit("Unhandled Developer Exception");
      this.timer = setTimeout(() => {
        this.activity.set("work");
        this.idle();
      }, 2000);
      return;
    }

    this.activity.set(this.activity() === "sleep" ? "look" : action);
    this.timer = setTimeout(() => {
      this.activity.set("work");
      this.idle();
    }, 1800);
  }

  private savedOutfit() {
    try {
      const n = Number(localStorage.getItem("desk-outfit"));
      return Number.isInteger(n) && n >= 0 && n < 6 ? n : 0;
    } catch {
      return 0;
    }
  }

  selectOutfit(n: number) {
    if (!Number.isInteger(n) || n < 0 || n >= this.colors.length) return;
    this.outfit.set(n);
    try {
      localStorage.setItem("desk-outfit", String(n));
    } catch {
      // The outfit remains available for this session when storage is blocked.
    }
  }

  selectActivity(action: "work" | "sleep" | "coffee" | "debug") {
    if (this.activity() === "cloud") return;
    clearTimeout(this.timer);
    this.sound.play(action);
    this.activity.set(action);
    if (action === "work") this.idle();
    else if (action !== "sleep")
      this.timer = setTimeout(() => {
        this.activity.set("work");
        this.idle();
      }, 1800);
  }

  changeOutfit() {
    if (this.activity() !== "cloud")
      this.selectOutfit((this.outfit() + 1) % this.colors.length);
  }
}
