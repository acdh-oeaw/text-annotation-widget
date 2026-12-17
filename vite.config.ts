import { fileURLToPath, URL } from "node:url";
import { resolve } from "path";

import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";
import vueDevTools from "vite-plugin-vue-devtools";

export default defineConfig(({ command }) => ({
	plugins: [vue(), command === "serve" ? vueDevTools() : null],
	resolve: {
		alias: {
			"@": fileURLToPath(new URL("./src", import.meta.url)),
		},
	},
	build: {
		outDir: "dist",
		// `public/` only serves the dev playground; keep it out of the published bundle.
		copyPublicDir: false,
		lib: {
			cssFileName: "style",
			entry: resolve(import.meta.dirname, "src/main.ts"),
			name: "TextAnnotationEditor",
			formats: ["iife"],
			fileName: (format) => `text-annotation.${format}.js`,
		},
	},
	define: {
		// Library mode leaves `process.env.*` untouched; Vue's IIFE bundle needs it replaced.
		"process.env.NODE_ENV": JSON.stringify(command === "build" ? "production" : "development"),
	},
}));
