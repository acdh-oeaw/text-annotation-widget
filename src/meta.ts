/**
 * The `meta` attribute of annotation marks.
 *
 * Integration contract with OpenAtlas, which parses saved HTML with `<mark
 * meta="(.*?)">(.*?)</mark>`: `meta` holds JSON with the keys `annotationId`, `entityId`,
 * `comment`, in that order, with unset values omitted.
 */

import type { AnnotationFields } from "./types";

export interface AnnotationMeta extends AnnotationFields {
	annotationId: string;
}

export function serializeMeta({ annotationId, entityId, comment }: AnnotationMeta): string {
	// Explicit key order; `JSON.stringify` drops `undefined` values.
	return JSON.stringify({ annotationId, entityId, comment });
}

export function parseMeta(raw: unknown): AnnotationMeta | null {
	if (typeof raw !== "string") return null;

	let value: unknown;
	try {
		value = JSON.parse(raw);
	} catch {
		return null;
	}
	if (value == null || typeof value !== "object") return null;

	const { annotationId, entityId, comment } = value as Record<string, unknown>;
	if (typeof annotationId !== "string" || annotationId === "") return null;

	return {
		annotationId,
		entityId:
			typeof entityId === "number" || typeof entityId === "string" ? entityId : undefined,
		comment: typeof comment === "string" ? comment : undefined,
	};
}

/**
 * Used when parsing source HTML: gives marks without a usable `annotationId` a fresh one, so every
 * annotation can be addressed by id. Valid meta is returned unchanged (byte for byte).
 */
export function ensureAnnotationId(raw: string | null): string | null {
	if (raw == null || parseMeta(raw) != null) return raw;

	let value: unknown;
	try {
		value = JSON.parse(raw);
	} catch {
		return raw;
	}
	if (value == null || typeof value !== "object") return raw;

	const { entityId, comment } = value as Record<string, unknown>;
	return serializeMeta({
		annotationId: generateId(),
		entityId:
			typeof entityId === "number" || typeof entityId === "string" ? entityId : undefined,
		comment: typeof comment === "string" ? comment : undefined,
	});
}

/**
 * Random UUID v4. `crypto.randomUUID` only exists in secure contexts (HTTPS or localhost), so fall
 * back to `crypto.getRandomValues`, which is available everywhere.
 */
export function generateId(): string {
	if (typeof crypto.randomUUID === "function") return crypto.randomUUID();

	const hex = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
		byte.toString(16).padStart(2, "0"),
	).join("");
	const variant = ((Number.parseInt(hex.charAt(16), 16) & 0x3) | 0x8).toString(16);

	return [
		hex.slice(0, 8),
		hex.slice(8, 12),
		`4${hex.slice(13, 16)}`,
		`${variant}${hex.slice(17, 20)}`,
		hex.slice(20, 32),
	].join("-");
}
