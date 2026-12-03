import { SoundService } from "../core/audio/sound.service";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DeskCharacter } from "./character.component";
import { UiService } from "../core/ui/ui.service";

describe("developer character", () => {
  const visit = vi.fn();
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    visit.mockClear();
    TestBed.configureTestingModule({
      imports: [DeskCharacter],
      providers: [
        { provide: UiService, useValue: { visit } },
        { provide: SoundService, useValue: { play: vi.fn() } },
      ],
    });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it("sleeps after idle, wakes, and returns to work", () => {
    const c = TestBed.createComponent(DeskCharacter).componentInstance;
    vi.advanceTimersByTime(20000);
    expect(c.activity()).toBe("sleep");
    c.interact();
    expect(c.activity()).toBe("look");
    vi.advanceTimersByTime(1800);
    expect(c.activity()).toBe("work");
  });

  it("unlocks cloud after eight clicks and recovers", () => {
    const c = TestBed.createComponent(DeskCharacter).componentInstance;
    for (let i = 0; i < 8; i++) c.interact();
    expect(c.activity()).toBe("cloud");
    expect(visit).toHaveBeenCalledWith("Unhandled Developer Exception");
    vi.advanceTimersByTime(2000);
    expect(c.activity()).toBe("work");
  });

  it("persists valid outfits and rejects invalid indices", () => {
    const c = TestBed.createComponent(DeskCharacter).componentInstance;
    c.selectOutfit(3);
    c.selectOutfit(99);
    expect(c.outfit()).toBe(3);
    expect(localStorage.getItem("desk-outfit")).toBe("3");
  });
});
