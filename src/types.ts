import type { EditorState, Transaction } from "prosemirror-state";
import type { EditorView } from "prosemirror-view";

export interface Entity {
	id: number;
	name: string;
}

export interface MenuItem {
	command: (state: EditorState, dispatch: (tr: Transaction) => void, view: EditorView) => boolean;
	dom: HTMLElement;
}

export interface Annotation {
	id: string;
	annotationText: string;
	from: number;
	to: number;
	entityId?: Entity["id"] | string;
	comment?: string;
}

/** The user-editable part of an annotation. */
export type AnnotationFields = Pick<Annotation, "entityId" | "comment">;
