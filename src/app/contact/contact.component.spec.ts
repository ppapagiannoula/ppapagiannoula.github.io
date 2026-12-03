import { TestBed } from "@angular/core/testing";
import { describe, expect, it, vi } from "vitest";
import { signal } from "@angular/core";
import { ContactCircuit } from "./contact.component";
import { UiService } from "../core/ui/ui.service";
import { CircuitEngine } from "./circuit-engine";

describe("contact circuit state", () => {
  it("tracks independent connections and forwards the latest input", () => {
    const calculate = vi.fn();
    TestBed.configureTestingModule({
      imports: [ContactCircuit],
      providers: [
        {
          provide: UiService,
          useValue: { copied: signal(false), copyEmail: vi.fn() },
        },
      ],
    }).overrideComponent(ContactCircuit, {
      set: {
        providers: [
          {
            provide: CircuitEngine,
            useValue: {
              calculate,
              status: signal("ready"),
              result: signal(null),
            },
          },
        ],
      },
    });
    const fixture = TestBed.createComponent(ContactCircuit);
    const c = fixture.componentInstance;
    fixture.detectChanges();
    const actions = () =>
      Array.from(
        fixture.nativeElement.querySelectorAll(
          ".contact-actions > *",
        ) as NodeListOf<HTMLElement>,
      );
    expect(actions()).toHaveLength(0);
    c.toggle(0);
    fixture.detectChanges();
    expect(actions().map((el) => el.textContent?.trim())).toEqual(["Mail"]);
    c.toggle(1);
    c.toggle(2);
    fixture.detectChanges();
    expect(c.count()).toBe(3);
    expect(actions()).toHaveLength(3);
    expect(actions()[1].getAttribute("href")).toBe(
      "https://github.com/ppapagiannoula",
    );
    expect(actions()[2].getAttribute("href")).toBe(
      "https://www.linkedin.com/in/paraskevi-papagiannoula/",
    );
    c.toggle(1);
    fixture.detectChanges();
    expect(actions()).toHaveLength(2);
    expect(c.count()).toBe(2);
    expect(calculate).toHaveBeenLastCalledWith({
      connected: [true, false, true],
      voltage: 5,
      resistance: 330,
    });
    fixture.destroy();
  });
});
