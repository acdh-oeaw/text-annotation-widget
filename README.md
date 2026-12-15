# Text Annotation Tool

A Vue 3 application that allows users to annotate text with entities and comments. Built with ProseMirror for rich text editing capabilities.

## Features

- **Text Annotation**: Select text and link it to predefined entities
- **Custom Comments**: Add comments to your annotations
- **Entity Management**: Link annotations to predefined entities
- **Annotation Management**: Edit and delete annotations with visual feedback

## Technology Stack

- Vue 3 with TypeScript
- ProseMirror for text editing
- Bootstrap for UI components
- Vite for build tooling

## Getting Started

### Prerequisites

- Node.js 24 LTS (24.15.0 or newer)
- pnpm 12

### Installation

```sh
# Install dependencies
pnpm install

# Start development server
pnpm dev

# Build for production
pnpm build
```

### Build Output and Usage

When you run `pnpm build`, the application will be built into the `dist/` directory with the following structure:

```
dist/
├── text-annotation.iife.js     # Main bundled JavaScript file
└── style.css                   # Compiled CSS
```

To use the built component in your project:

1. Copy the files from the `dist/` directory to your project
2. Include the files in your HTML & use the component in your application:

```html
<link href="path/to/style.css" rel="stylesheet" />
<script src="path/to/text-annotation.iife.js"></script>
<div id="app"></div>
<script>
	const app = TextAnnotationEditor.createTextAnnotationApp({
		linkedEntities: yourlinkedEntitiesArray || [],
		sourceText: yourSourceText || "",
	});
</script>
```

The build configuration (in `vite.config.ts`) is set up to:

- Bundle the application as an IIFE (Immediately Invoked Function Expression)
- Externalize Bootstrap to reduce bundle size
- Generate a single JavaScript file and CSS file
- Make the component globally available as `TextAnnotationEditor`

## Development checks

Run `pnpm lint:check`, `pnpm format:check`, `pnpm styles:check`, and `pnpm types:check`.
The corresponding `lint:fix`, `format:fix`, and `styles:fix` scripts apply fixes.

Run `pnpm build` before `pnpm test:e2e`. The browser tests load the generated widget
the same way OpenAtlas does and run in Chromium and Firefox. Install both browsers
with `pnpm exec playwright install chromium firefox`.

## Releasing to npm

Run `pnpm exec changeset` and commit the generated release note with your change.
CI runs validation, the build, and end-to-end tests on every branch push.
After CI passes on the current `main` commit, the release workflow opens or
updates a version pull request. Merging that pull request triggers CI again.
Once CI passes, the release workflow builds the widget and publishes the new
version of `@acdh-oeaw/text-annotation-widget`.

In the GitHub repository's Actions settings, allow GitHub Actions to create pull
requests. In the npm package settings, add a GitHub Actions trusted publisher
for organization `acdh-oeaw`, repository `text-annotation-widget`, and workflow
`release.yml`. Leave the environment field empty and allow direct publishing.

## License

[MIT License](LICENSE.md)
