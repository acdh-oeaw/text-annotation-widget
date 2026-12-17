/**
 * Port of OpenAtlas' `AnnotationText.extract_annotations` (openatlas/models/annotation.py).
 *
 * OpenAtlas stores the widget's `#editor .ProseMirror` innerHTML and runs it through this logic on
 * the server. Keeping a faithful copy here lets the playground and tests check the integration
 * contract without an OpenAtlas instance.
 */

export interface OpenAtlasAnnotation {
	entity_id: number | string | null;
	text: string | null;
	link_start: number;
	link_end: number;
}

export interface OpenAtlasExtraction {
	text: string | null;
	data: Array<OpenAtlasAnnotation>;
}

export const openAtlasMarkPattern = /<mark meta="(.*?)">(.*?)<\/mark>/g;

export function extractOpenAtlasAnnotations(html: string): OpenAtlasExtraction {
	if (!html) return { text: null, data: [] };

	let text = html.replaceAll("</p><p>", "\n\n");
	for (const item of ["<p>", "</p>", '<br class="ProseMirror-trailingBreak">']) {
		text = text.replaceAll(item, "");
	}
	text = text.replace(/(<br>\s*)+$/, "");
	text = text.replaceAll("<br>", "\n").replaceAll("&quot;", '"');

	const data: Array<OpenAtlasAnnotation> = [];
	let offset = 0;

	const result = text.replace(
		openAtlasMarkPattern,
		(match: string, rawMeta: string, inner: string, start: number) => {
			const meta = JSON.parse(rawMeta) as { entityId?: number | string; comment?: string };
			const linkStart = start + offset;
			data.push({
				entity_id: meta.entityId ?? null,
				text: meta.comment ?? null,
				link_start: linkStart,
				link_end: linkStart + inner.length,
			});
			offset += inner.length - match.length;
			return inner;
		},
	);

	return { text: result, data };
}
