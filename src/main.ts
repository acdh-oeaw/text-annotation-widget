import { createApp, h } from "vue";

import ProseMirrorEditor from "./components/prose-mirror-editor.vue";
import type { Entity } from "./types";

export type { Annotation, Entity } from "./types";

export interface TextAnnotationAppOptions {
	linkedEntities?: Array<Entity>;
	sourceText?: string;
	/** Mount target. Defaults to `#app`, which is what OpenAtlas provides. */
	el?: string | Element;
}

export function createTextAnnotationApp({
	linkedEntities = [],
	sourceText = "",
	el = "#app",
}: TextAnnotationAppOptions = {}) {
	const app = createApp({
		render: () => h("div", [h(ProseMirrorEditor, { linkedEntities, sourceText })]),
	});

	app.mount(el);
	return app;
}
