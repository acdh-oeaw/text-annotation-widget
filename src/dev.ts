/**
 * Dev playground entry, loaded by `index.html` (`pnpm dev`). Not part of the library build.
 *
 * Query parameters:
 *
 * - `scenario`: one of the keys in `src/dev/scenarios.ts`
 * - `bootstrap=0`: render without Bootstrap, i.e. without the host page styles OpenAtlas provides
 */

import { createApp } from "vue";

import Playground from "./dev/playground.vue";
import { defaultScenario, isScenarioName } from "./dev/scenarios";

const params = new URLSearchParams(window.location.search);
const scenarioParam = params.get("scenario");
const scenarioName = isScenarioName(scenarioParam) ? scenarioParam : defaultScenario;
const bootstrap = params.get("bootstrap") !== "0";

if (bootstrap) {
	await import("bootstrap/dist/css/bootstrap.min.css");
}

createApp(Playground, { scenarioName, bootstrap }).mount("#playground");
