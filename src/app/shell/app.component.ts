import { Publish } from "../traces/publish/publish.component";
import { Traces } from "../traces/world/world.component";
import { Tools } from "../tools/tools.component";
import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
} from "@angular/core";
import { UiService } from "../core/ui/ui.service";
import Portfolio from "../environments/portfolio/portfolio.component";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "app-root",
  imports: [Portfolio, Tools, Publish, Traces],
  host: {
    "(window:popstate)": "route()",
    "(window:hashchange)": "route()",
  },
  templateUrl: "./app.component.html",
})
export class App {
  readonly s = inject(UiService);
  readonly world = signal(location.pathname.replace(/\/$/, "") === "/traces");

  navigate(e: MouseEvent, url: string) {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)
      return;
    e.preventDefault();
    const section = url.startsWith("/#") ? url.slice(2) : null;
    const path = section ? "/" : url;
    if (location.pathname !== path || location.hash)
      history.pushState(null, "", path);
    this.route(section);
  }

  route(section: string | null = null) {
    this.world.set(location.pathname.replace(/\/$/, "") === "/traces");
    const target = section || location.hash.slice(1);
    if (this.world() || !target) window.scrollTo(0, 0);
    else {
      if (location.hash) history.replaceState(null, "", "/");
      requestAnimationFrame(() =>
        document.getElementById(target)?.scrollIntoView(),
      );
    }
  }
}
