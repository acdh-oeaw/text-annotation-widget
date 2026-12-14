import { fileURLToPath, URL } from "node:url";
import { resolve } from "path";

import vue from "@vitejs/plugin-vue";
import autoprefixer from "autoprefixer";
import { defineConfig } from "vite";
import vueDevTools from "vite-plugin-vue-devtools";

// https://vite.dev/config/
export default defineConfig({
	optimizeDeps: {
		include: ["bootstrap"],
	},
	css: {
		postcss: {
			plugins: [autoprefixer()],
		},
	},
	plugins: [vue(), vueDevTools()],
	resolve: {
		alias: {
			process: "process/browser",
			"@": fileURLToPath(new URL("./src", import.meta.url)),
			vue: "vue/dist/vue.esm-bundler.js",
		},
	},
	build: {
		target: ["es2020", "edge88", "firefox78", "chrome87", "safari14"],
		outDir: "dist",
		lib: {
			cssFileName: "style",
			entry: resolve(import.meta.dirname, "src/main.ts"),
			name: "TextAnnotationEditor",
			formats: ["iife"],
			fileName: (format) => `text-annotation.${format}.js`,
		},
		rolldownOptions: {
			external: ["bootstrap"],
			output: {
				globals: {
					bootstrap: "bootstrap",
				},
			},
		},
	},
	define: {
		"process.env.NODE_ENV": JSON.stringify(process.env.NODE_ENV || "development"),
	},
});
