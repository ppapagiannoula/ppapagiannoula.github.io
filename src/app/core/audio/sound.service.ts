import { Injectable, signal, inject, DestroyRef } from "@angular/core";
export type CharacterSound = "work" | "debug" | "sleep" | "coffee";
@Injectable({ providedIn: "root" })
export class SoundService {
  readonly enabled = signal(this.preference());
  private audio?: HTMLAudioElement;
  constructor() {
    inject(DestroyRef).onDestroy(() => this.audio?.pause());
  }
  private preference() {
    try {
      return localStorage.getItem("portfolio-sound") !== "off";
    } catch {
      return true;
    }
  }
  toggle() {
    this.enabled.update((v) => !v);
    try {
      localStorage.setItem("portfolio-sound", this.enabled() ? "on" : "off");
    } catch {
      /* Session preference remains active. */
    }
    if (!this.enabled()) this.audio?.pause();
  }
  play(sound: CharacterSound) {
    if (!this.enabled()) return;
    this.audio?.pause();
    const audio = new Audio(`/assets/sounds/${sound}.mp3`);
    this.audio = audio;
    audio.volume = 0.35;
    void audio.play().catch(() => {
      /* Browser policy or unavailable asset: visual interaction continues. */
    });
  }
}
