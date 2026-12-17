<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef, type App } from "vue";

import { createTextAnnotationApp } from "../main";
import { extractOpenAtlasAnnotations, type OpenAtlasExtraction } from "./openatlas";
import { scenarios, type ScenarioName } from "./scenarios";

const props = defineProps<{
	scenarioName: ScenarioName;
	bootstrap: boolean;
}>();

interface InstanceOutput {
	html: string;
	extraction: OpenAtlasExtraction | null;
	error: string | null;
}

const scenario = scenarios[props.scenarioName];
const hosts = useTemplateRef<Array<HTMLElement>>("hosts");
const outputs = ref<Array<InstanceOutput>>(
	scenario.instances.map(() => ({ html: "", extraction: null, error: null })),
);

const apps: Array<App> = [];
const observers: Array<MutationObserver> = [];

/** The first instance uses the default `#app` target, exactly like OpenAtlas. */
function hostId(index: number): string {
	return index === 0 ? "app" : `app-${index + 1}`;
}

function readOutput(host: HTMLElement): InstanceOutput {
	// Same lookup OpenAtlas' `saveAnnotationText` does, scoped to this instance.
	const html = host.querySelector(".ProseMirror")?.innerHTML ?? "";
	try {
		return { html, extraction: extractOpenAtlasAnnotations(html), error: null };
	} catch (error) {
		return { html, extraction: null, error: String(error) };
	}
}

function navigate(params: Record<string, string>) {
	const url = new URL(window.location.href);
	for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
	window.location.assign(url);
}

onMounted(() => {
	scenario.instances.forEach((fixture, index) => {
		const host = hosts.value?.[index];
		if (host == null) return;

		apps.push(
			createTextAnnotationApp({
				...fixture,
				el: index === 0 ? undefined : host,
			}),
		);

		const update = () => {
			outputs.value[index] = readOutput(host);
		};
		const observer = new MutationObserver(update);
		observer.observe(host, {
			attributes: true,
			characterData: true,
			childList: true,
			subtree: true,
		});
		observers.push(observer);
		update();
	});
});

onBeforeUnmount(() => {
	observers.forEach((observer) => observer.disconnect());
	apps.forEach((app) => app.unmount());
});
</script>

<template>
	<div class="playground">
		<header class="playground-controls">
			<h1>Text annotation widget</h1>
			<label>
				Scenario
				<select
					:value="props.scenarioName"
					@change="navigate({ scenario: ($event.target as HTMLSelectElement).value })"
				>
					<option v-for="(entry, name) in scenarios" :key="name" :value="name">
						{{ entry.label }}
					</option>
				</select>
			</label>
			<label>
				<input
					type="checkbox"
					:checked="props.bootstrap"
					@change="navigate({ bootstrap: props.bootstrap ? '0' : '1' })"
				/>
				Bootstrap host styles
			</label>
			<p class="playground-description">{{ scenario.description }}</p>
		</header>

		<section v-for="(output, index) in outputs" :key="index" class="playground-instance">
			<div :id="hostId(index)" ref="hosts" class="playground-widget"></div>

			<aside class="playground-output">
				<h2>Saved HTML <small>(#editor .ProseMirror innerHTML)</small></h2>
				<pre>{{ output.html }}</pre>

				<h2>OpenAtlas extraction</h2>
				<pre v-if="output.error" class="playground-error">{{ output.error }}</pre>
				<template v-else-if="output.extraction">
					<pre>{{ output.extraction.text }}</pre>
					<pre>{{ JSON.stringify(output.extraction.data, null, 2) }}</pre>
				</template>
			</aside>
		</section>
	</div>
</template>

<style scoped>
.playground {
	display: grid;
	gap: 1.5rem;
	padding: 1.5rem;
	font-family: system-ui, sans-serif;
}

.playground-controls {
	display: flex;
	flex-wrap: wrap;
	gap: 1rem;
	align-items: center;
}

.playground-controls h1 {
	margin: 0;
	font-size: 1.25rem;
}

.playground-description {
	flex-basis: 100%;
	margin: 0;
	color: rgb(90 90 90);
}

.playground-instance {
	display: grid;
	grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
	gap: 1.5rem;
}

.playground-output h2 {
	font-size: 0.875rem;
}

.playground-output pre {
	overflow: auto;
	max-height: 20rem;
	padding: 0.5rem;
	border-radius: 4px;
	background: rgb(245 245 245);
	font-size: 0.75rem;
	white-space: pre-wrap;
	word-break: break-all;
}

.playground-error {
	color: rgb(180 0 0);
}
</style>
