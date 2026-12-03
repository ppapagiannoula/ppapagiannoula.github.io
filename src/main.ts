import { bootstrapApplication } from "@angular/platform-browser";
import { App } from "./app/shell/app.component";
bootstrapApplication(App)
  .then(() => window.dispatchEvent(new Event("portfolio-ready")))
  .catch(console.error);
