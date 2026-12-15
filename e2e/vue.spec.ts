import { expect, test } from "@playwright/test";

const script = "dist/text-annotation.iife.js";
const stylesheet = "dist/style.css";

async function mount(page: import("@playwright/test").Page, sourceText: string) {
	await page.route("http://localhost/widget", (route) =>
		route.fulfill({ contentType: "text/html", body: '<div id="app"></div>' }),
	);
	await page.goto("http://localhost/widget");
	await page.addStyleTag({ path: stylesheet });
	await page.addScriptTag({ path: script });
	await page.evaluate((sourceText) => {
		const { TextAnnotationEditor } = window as unknown as Window & {
			TextAnnotationEditor: {
				createTextAnnotationApp(options: {
					linkedEntities: { id: number; name: string }[];
					sourceText: string;
				}): unknown;
			};
		};
		TextAnnotationEditor.createTextAnnotationApp({
			linkedEntities: [{ id: 7, name: "Church" }],
			sourceText,
		});
	}, sourceText);
}

test.describe("openAtlas widget", () => {
	test("mounts with empty input", async ({ page }) => {
		await mount(page, "");
		await expect(page.locator("#editor .ProseMirror")).toBeEditable();
	});

	test("round trips annotation changes through the editor HTML", async ({ page }) => {
		await mount(
			page,
			'<mark meta="{&quot;annotationId&quot;:&quot;a-1&quot;,&quot;entityId&quot;:7,&quot;comment&quot;:&quot;Original&quot;}">Church</mark>',
		);
		const editor = page.locator("#editor .ProseMirror");
		const annotation = editor.locator("mark");
		await expect(annotation).toHaveText("Church");
		await expect(page.getByText("Entity ID: 7 | Comment: Original")).toBeVisible();

		const controls = page.getByRole("listitem").getByRole("button");
		await controls.first().click();
		await page.getByLabel("Comment").fill("Updated");
		await page.getByRole("button", { name: "Edit" }).click();
		await expect(annotation).toHaveAttribute("meta", /"entityId":7,"comment":"Updated"/);

		await controls.first().click();
		await page.getByLabel("Linked Entities").selectOption({ label: "None" });
		const saveEdit = page.getByRole("button", { name: "Edit" });
		await page.getByLabel("Comment").fill("");
		await expect(saveEdit).toBeDisabled();
		await page.getByLabel("Comment").fill("   ");
		await expect(saveEdit).toBeDisabled();
		await page.getByLabel("Comment").fill("Updated");
		await expect(saveEdit).toBeEnabled();
		await saveEdit.click();
		await expect(annotation).toHaveAttribute(
			"meta",
			JSON.stringify({ annotationId: "a-1", comment: "Updated" }),
		);
		await expect(page.getByText("Comment: Updated", { exact: true })).toBeVisible();

		await controls.last().click();
		await expect(annotation).toHaveCount(0);

		await editor.click();
		await editor.press("Control+a");
		await expect
			.poll(() => page.evaluate(() => window.getSelection()?.toString()))
			.toBe("Church");
		await page.getByText("Annotate", { exact: true }).click();
		await page.getByLabel("Linked Entities").selectOption("7");
		await page.getByLabel("Comment").fill("Added");
		await page.getByRole("button", { name: "Add", exact: true }).click();
		await expect(annotation).toHaveText("Church");
		await expect(annotation).toHaveAttribute("meta", /"entityId":7,"comment":"Added"/);
	});
});
