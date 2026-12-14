<script setup lang="ts">
import ProseMirrorEditor from "../components/prose-mirror-editor.vue";
</script>

<template>
	<main>
		<ProseMirrorEditor :linked-entities="[]" source-text="" />
	</main>
</template>
