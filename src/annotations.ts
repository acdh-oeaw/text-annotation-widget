/**
 * Annotation model on top of the ProseMirror document.
 *
 * The document is the single source of truth: the annotation list is always derived from the
 * `annotation` marks in it, never kept alongside. That keeps undo/redo, typing and deletions in
 * sync automatically.
 */

import type { Node as ProseMirrorNode } from "prosemirror-model";
import type { EditorState, Transaction } from "prosemirror-state";

import { parseMeta, serializeMeta, type AnnotationMeta } from "./meta";
import { schema } from "./schema";
import type { Annotation, AnnotationFields } from "./types";

/**
 * Lists all annotations in document order. Adjacent inline nodes carrying the same mark form a
 * single annotation. An id can occur in more than one range (e.g. after a paragraph split); each
 * range is listed, and the commands below act on all ranges of an id.
 */
export function readAnnotations(doc: ProseMirrorNode): Array<Annotation> {
	const annotations: Array<Annotation> = [];
	let current: Annotation | null = null;
	let currentRawMeta: unknown = null;

	doc.descendants((node, pos) => {
		if (!node.isInline) return true;

		const mark = schema.marks.annotation.isInSet(node.marks);
		const meta = mark ? parseMeta(mark.attrs.meta) : null;
		if (mark == null || meta == null) {
			current = null;
			return false;
		}

		const end = pos + node.nodeSize;
		if (current != null && current.to === pos && currentRawMeta === mark.attrs.meta) {
			current.to = end;
		} else {
			current = {
				id: meta.annotationId,
				annotationText: "",
				from: pos,
				to: end,
				entityId: meta.entityId,
				comment: meta.comment,
			};
			currentRawMeta = mark.attrs.meta;
			annotations.push(current);
		}
		return false;
	});

	for (const annotation of annotations) {
		annotation.annotationText = doc.textBetween(annotation.from, annotation.to, " ");
	}

	return annotations;
}

export function findAnnotationRanges(doc: ProseMirrorNode, id: string): Array<Annotation> {
	return readAnnotations(doc).filter((annotation) => annotation.id === id);
}

/** Returns an error message if `from`–`to` cannot be annotated, otherwise `null`. */
export function validateAnnotationRange(
	state: EditorState,
	from: number,
	to: number,
): string | null {
	if (from >= to) return "Please select text to annotate.";
	if (from < 0 || to > state.doc.content.size) return "Invalid selection range.";

	if (state.doc.rangeHasMark(from, to, schema.marks.annotation)) {
		return "Cannot add annotation: Overlapping annotation detected.";
	}

	const $from = state.doc.resolve(from);
	const $to = state.doc.resolve(to);
	let hasHardBreak = false;
	state.doc.nodesBetween(from, to, (node) => {
		if (node.type === schema.nodes.hard_break) hasHardBreak = true;
		return !hasHardBreak;
	});
	if (hasHardBreak || !$from.sameParent($to)) {
		return "Annotations across line breaks are not allowed.";
	}

	return null;
}

export function addAnnotation(
	state: EditorState,
	from: number,
	to: number,
	meta: AnnotationMeta,
): Transaction {
	return state.tr.addMark(
		from,
		to,
		schema.marks.annotation.create({ meta: serializeMeta(meta) }),
	);
}

/** Returns `null` if no annotation with that id exists. */
export function updateAnnotation(
	state: EditorState,
	id: string,
	fields: AnnotationFields,
): Transaction | null {
	const ranges = findAnnotationRanges(state.doc, id);
	if (ranges.length === 0) return null;

	const mark = schema.marks.annotation.create({
		meta: serializeMeta({ annotationId: id, ...fields }),
	});
	const tr = state.tr;
	for (const { from, to } of ranges) {
		tr.removeMark(from, to, schema.marks.annotation).addMark(from, to, mark);
	}
	return tr;
}

/** Returns `null` if no annotation with that id exists. */
export function removeAnnotation(state: EditorState, id: string): Transaction | null {
	const ranges = findAnnotationRanges(state.doc, id);
	if (ranges.length === 0) return null;

	const tr = state.tr;
	for (const { from, to } of ranges) {
		tr.removeMark(from, to, schema.marks.annotation);
	}
	return tr;
}
