import { ContactCircuit } from "../../contact/contact.component";
import { DeskCharacter } from "../../character/character.component";
import { Geometry } from "../geometry/geometry.component";
import { Component, ChangeDetectionStrategy, inject } from "@angular/core";
import { UiService } from "../../core/ui/ui.service";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "app-portfolio-home",
  imports: [Geometry, DeskCharacter, ContactCircuit],
  templateUrl: "./portfolio.component.html",
})
export default class Portfolio {
  readonly s = inject(UiService);
  openProject(id: string, dialog: HTMLDialogElement) {
    this.s.choose(id);
    dialog.showModal();
  }
  closeOutside(event: MouseEvent, dialog: HTMLDialogElement) {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      dialog.close();
  }
}
