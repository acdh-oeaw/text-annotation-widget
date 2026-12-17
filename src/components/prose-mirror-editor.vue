<script lang="ts" setup>
import "../assets/editor.css";

import { PencilIcon, Trash2Icon } from "@lucide/vue";
import { DOMParser as ProseMirrorDOMParser } from "prosemirror-model";
import { EditorState, Plugin, type Transaction } from "prosemirror-state";
import { EditorView } from "prosemirror-view";
import { onMounted, ref, shallowRef } from "vue";

import { useErrorHandler } from "@/composables/use-handle-error";

import {
	addAnnotation,
	readAnnotations,
	removeAnnotation,
	updateAnnotation,
	validateAnnotationRange,
} from "../annotations";
import { generateId } from "../meta";
import {
	schema,
	keyBoardPlugins,
	createPreventLineBreakPlugin,
	createPasteNormalizerPlugin,
	createAnnotationClickEdgePlugin,
	createAnnotationArrowKeyPlugin,
} from "../schema";
import type { Annotation, AnnotationFields, Entity, MenuItem } from "../types";
import EditorPopup from "./editor-popup.vue";

const MenuView = class {
	destroy() {
		this.dom.remove();
	}
	items: MenuItem[];
	editorView: EditorView;
	dom: HTMLElement;

	constructor(items: MenuItem[], editorView: EditorView) {
		this.items = items;
		this.editorView = editorView;

		this.dom = document.createElement("div");
		this.dom.className = "menubar";
		items.forEach(({ dom }) => this.dom.appendChild(dom));

		this.dom.addEventListener("mousedown", (e) => {
			e.preventDefault();
			editorView.focus();
			items.forEach(({ command, dom }) => {
				if (dom.contains(e.target as HTMLElement))
					command(editorView.state, editorView.dispatch, editorView);
			});
		});
	}
};

const { handleError, errorMessage, errorOccured } = useErrorHandler();
const preventLineBreakInAnnotationsPlugin = createPreventLineBreakPlugin(handleError);
const handleAnnotationEdgePlugin = createAnnotationClickEdgePlugin();
const handleArrowKeys = createAnnotationArrowKeyPlugin(schema);
const handlePastingPlugin = createPasteNormalizerPlugin(schema, handleError);

const props = defineProps<{
	linkedEntities: Array<Entity>;
	sourceText: string;
}>();

const editorRef = ref<HTMLDivElement | null>(null);
const editorView = shallowRef<EditorView | null>(null);
const annotationSelected = ref(false);
const selectionRange = ref<{ from: number; to: number } | null>(null);
const currentEditAnnotation = ref<Annotation | null>(null);

/** Derived from the document on every change, in document order. Never mutate directly. */
const annotations = shallowRef<Array<Annotation>>([]);

function annotationDetails({ entityId, comment }: AnnotationFields): string {
	return [
		entityId != null ? `Entity ID: ${entityId}` : null,
		comment ? `Comment: ${comment}` : null,
	]
		.filter(Boolean)
		.join(" | ");
}

// Make a custom menu
const menuPlugin = (items: MenuItem[]) => {
	return new Plugin({
		view(editorView) {
			const menuView = new MenuView(items, editorView);
			if (editorView.dom.parentNode != null) {
				editorView.dom.parentNode.insertBefore(menuView.dom, editorView.dom);
			}
			return menuView;
		},
	});
};

const annotateButton: MenuItem = {
	command: (state) => {
		const { from, to } = state.selection;
		const error = validateAnnotationRange(state, from, to);
		if (error) {
			handleError(error);
			return false;
		}

		selectionRange.value = { from, to };
		annotationSelected.value = true;
		return true;
	},
	dom: icon("Annotate", "annotate"),
};

function icon(text: string, name: string) {
	const span = document.createElement("span");
	span.className = "menuicon " + name;
	span.title = name;
	span.textContent = text;
	span.style.cursor = "pointer";
	return span;
}

function closeDialog() {
	annotationSelected.value = false;
	selectionRange.value = null;
	currentEditAnnotation.value = null;
}

function dispatch(tr: Transaction | null, notFoundMessage = "Annotation not found.") {
	if (!editorView.value || tr == null) {
		handleError(notFoundMessage);
		return;
	}
	editorView.value.dispatch(tr);
}

const handleAddAnnotation = (fields: AnnotationFields) => {
	const view = editorView.value;
	if (!selectionRange.value || !view) {
		handleError("Editor view or selection range is not available.");
		return;
	}

	const { from, to } = selectionRange.value;
	// Re-check: the document may have changed while the dialog was open.
	const error = validateAnnotationRange(view.state, from, to);
	if (error) {
		handleError(error);
	} else {
		view.dispatch(
			addAnnotation(view.state, from, to, { annotationId: generateId(), ...fields }),
		);
	}
	closeDialog();
};

const editAnnotation = (annotation: Annotation) => {
	currentEditAnnotation.value = { ...annotation };
	annotationSelected.value = true;
};

const handleEditAnnotation = (fields: AnnotationFields) => {
	const annotation = currentEditAnnotation.value;
	const view = editorView.value;
	if (annotation && view) {
		dispatch(
			updateAnnotation(view.state, annotation.id, fields),
			"Failed to find the annotation for editing.",
		);
	}
	closeDialog();
};

const handleRemoveAnnotation = (id: string) => {
	const view = editorView.value;
	dispatch(view ? removeAnnotation(view.state, id) : null);
};

onMounted(() => {
	if (!editorRef.value) return;

	const parsedDoc = new DOMParser().parseFromString(props.sourceText, "text/html");
	const doc = ProseMirrorDOMParser.fromSchema(schema).parse(parsedDoc.body);

	const state = EditorState.create({
		schema,
		doc,
		plugins: [
			menuPlugin([annotateButton]),
			handleArrowKeys,
			...preventLineBreakInAnnotationsPlugin,
			handlePastingPlugin,
			handleAnnotationEdgePlugin,
			keyBoardPlugins.historyPlugin,
			keyBoardPlugins.undoRedoKeymap,
			keyBoardPlugins.backspaceKeymap,
		],
	});

	const view = new EditorView(editorRef.value, {
		state,
		dispatchTransaction(tr) {
			const oldDoc = view.state.doc;
			view.updateState(view.state.apply(tr));
			if (view.state.doc !== oldDoc) annotations.value = readAnnotations(view.state.doc);
		},
	});
	editorView.value = view;
	annotations.value = readAnnotations(doc);
});
</script>

<template>
	<div id="text-annotation">
		<div id="editor" ref="editorRef" class="border p-3 mb-3"></div>

		<div v-if="errorOccured" class="text-danger d-flex">
			<span>{{ errorMessage }}</span>
		</div>

		<h2 class="y-4 fs-6 fw-bold">Annotations</h2>

		<div class="pb-2" v-if="annotations.length > 0">
			<ul class="list-unstyled mt-2">
				<li
					v-for="annotation in annotations"
					:key="`${annotation.id}:${annotation.from}`"
					class="d-flex justify-content-between align-items-center p-4 bg-light border rounded-lg shadow-sm hover-bg-light transition-colors"
				>
					<div class="flex-grow-1">
						<p class="mb-1 fw-bold">{{ annotation.annotationText }}</p>
						<p class="text-muted mb-0 small">
							{{ annotationDetails(annotation) }}
						</p>
					</div>
					<div class="d-flex align-items-center gap-2">
						<button
							type="button"
							class="button-hover d-flex align-items-center justify-content-center rounded-circle bg-primary bg-opacity-10 p-2 text-primary transition"
							@click="editAnnotation(annotation)"
						>
							<PencilIcon :size="16" />
						</button>
						<button
							type="button"
							class="button-hover d-flex align-items-center justify-content-center rounded-circle bg-danger bg-opacity-10 p-2 text-danger transition"
							@click="handleRemoveAnnotation(annotation.id)"
						>
							<Trash2Icon :size="16" />
						</button>
					</div>
				</li>
			</ul>
		</div>

		<div v-else class="text-muted fs-6">No annotations have been added yet.</div>

		<div>
			<EditorPopup
				@add-annotation="handleAddAnnotation"
				@cancel-annotation="closeDialog"
				:triggerAnnotation="annotationSelected"
				:entities="props.linkedEntities"
				:annotation="currentEditAnnotation ?? undefined"
				@edit-annotation="handleEditAnnotation"
			/>
		</div>
	</div>
</template>
