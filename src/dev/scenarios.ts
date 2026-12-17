/**
 * Fixtures for the dev playground (and, later, the test suites).
 *
 * `sourceText` mirrors what OpenAtlas passes in: its `Entity.get_annotated_text` renders the stored
 * plain-text description (newlines as `\n`) with `<mark meta="…">` elements re-inserted.
 */

import type { Entity } from "../types";

export interface WidgetFixture {
	linkedEntities: Array<Entity>;
	sourceText: string;
}

export interface Scenario {
	label: string;
	description: string;
	instances: Array<WidgetFixture>;
}

interface MarkMeta {
	annotationId: string;
	entityId?: Entity["id"];
	comment?: string;
}

/** Builds a mark the same way OpenAtlas does: `json.dumps(meta).replace('"', '&quot;')`. */
export function openAtlasMark(text: string, meta: MarkMeta): string {
	return `<mark meta="${JSON.stringify(meta).replaceAll('"', "&quot;")}">${text}</mark>`;
}

const entities: Array<Entity> = [
	{ id: 1, name: "St. Stephen's Cathedral" },
	{ id: 2, name: "Vienna" },
	{ id: 3, name: "Rudolf IV" },
];

const plainText =
	"St. Stephen's Cathedral is the mother church of the Archdiocese of Vienna.\n" +
	"Its current Romanesque and Gothic form was largely initiated by Duke Rudolf IV.";

const annotatedText =
	`${openAtlasMark("St. Stephen's Cathedral", { annotationId: "a-1", entityId: 1 })} is the mother church of the Archdiocese of ` +
	`${openAtlasMark("Vienna", { annotationId: "a-2", entityId: 2, comment: "Capital of Austria" })}.\n` +
	"Its current Romanesque and Gothic form was largely initiated by Duke " +
	`${openAtlasMark("Rudolf IV", { annotationId: "a-3", comment: "Founder of the University of Vienna" })}.`;

const manyEntities: Array<Entity> = Array.from({ length: 250 }, (_, index) => ({
	id: index + 1,
	name: `Entity ${String(index + 1).padStart(3, "0")}`,
}));

const longText = Array.from(
	{ length: 40 },
	(_, index) =>
		`Paragraph ${index + 1}. Lorem ipsum dolor sit amet, consectetur adipiscing elit, ` +
		`sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.`,
).join("\n");

export const scenarios = {
	empty: {
		label: "Empty",
		description: "No source text, no linked entities.",
		instances: [{ linkedEntities: [], sourceText: "" }],
	},
	"plain-text": {
		label: "Plain text",
		description: "Multi-line text without annotations.",
		instances: [{ linkedEntities: entities, sourceText: plainText }],
	},
	"existing-annotations": {
		label: "Existing annotations",
		description: "Annotations as OpenAtlas renders them: with entity, with comment, with both.",
		instances: [{ linkedEntities: entities, sourceText: annotatedText }],
	},
	"many-entities": {
		label: "Many entities",
		description: "250 linked entities to choose from.",
		instances: [{ linkedEntities: manyEntities, sourceText: plainText }],
	},
	"long-text": {
		label: "Long text",
		description: "40 lines of text, to check scrolling and performance.",
		instances: [{ linkedEntities: entities, sourceText: longText }],
	},
	"two-instances": {
		label: "Two instances",
		description: "Two widgets on one page (ids currently collide, see plan step 4).",
		instances: [
			{ linkedEntities: entities, sourceText: annotatedText },
			{ linkedEntities: entities, sourceText: plainText },
		],
	},
} satisfies Record<string, Scenario>;

export type ScenarioName = keyof typeof scenarios;

export const defaultScenario: ScenarioName = "existing-annotations";

export function isScenarioName(value: string | null): value is ScenarioName {
	return value != null && Object.hasOwn(scenarios, value);
}
