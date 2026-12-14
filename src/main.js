import "@fortawesome/fontawesome-free/css/fontawesome.css";
import "@fortawesome/fontawesome-free/css/solid.css";
import "@fortawesome/fontawesome-free/css/regular.css";
import "./site.css";
import "./register-offline.js";

import { initEffects } from "./effects.js";
import { initCycle } from "./cycle-view.js";
import { initNavigation } from "./navigation.js";
import { initTelemetry } from "./telemetry.js";
import { initTracker } from "./tracker.js";
import { initWizard } from "./wizard.js";

initWizard(initTracker());
initTelemetry();
initEffects();
initCycle();
initNavigation();
