import {
  Component,
  inject,
  ChangeDetectionStrategy,
  effect,
  viewChild,
  ElementRef,
} from "@angular/core";
import { Archive } from "../archive.service";

@Component({
  selector: "app-trace-publish",
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./publish.component.html",
})
export class Publish {
  readonly a = inject(Archive);
  private readonly dialog =
    viewChild.required<ElementRef<HTMLDialogElement>>("publishDialog");
  constructor() {
    effect(() => {
      const draft = this.a.draft();
      const dialog = this.dialog().nativeElement;
      if (draft && !dialog.open) dialog.showModal();
      else if (!draft && dialog.open) dialog.close();
    });
  }
  close() {
    if (!this.a.busy()) this.a.draft.set(null);
  }
  cancel(event: Event) {
    event.preventDefault();
    this.close();
  }
  outside(event: MouseEvent, dialog: HTMLDialogElement) {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      this.close();
  }
}
