/// <reference types="vite/client" />

// Oxlint's TypeScript backend needs a declaration for Vue module imports.
declare module "*.vue" {
	import type { DefineComponent } from "vue";
	const component: DefineComponent;
	export default component;
}
