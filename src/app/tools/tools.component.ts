import { DrawingService } from "../core/drawing/drawing.service";
import { SoundService } from "../core/audio/sound.service";
import { tokenKeys } from "../core/theme/theme-model";
import { PixelColor } from "./pixel-color/pixel-color.component";
import { Archive } from "../traces/archive.service";
import { Inspector } from "./inspector/inspector.component";
import { Component, ChangeDetectionStrategy, inject } from "@angular/core";
import { UiService } from "../core/ui/ui.service";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "app-web-tools",
  standalone: true,
  imports: [Inspector, PixelColor],
  templateUrl: "./tools.component.html",
})
export class Tools {
  readonly drawing = inject(DrawingService);
  readonly sound = inject(SoundService);
  readonly tokenKeys = tokenKeys;
  readonly s = inject(UiService);
  readonly archive = inject(Archive);
}
