<script setup lang="ts">
import { RouterView } from "vue-router";
</script>

<template>
	<header>
		<div class="wrapper">
			<Index />
		</div>
	</header>

	<RouterView />
</template>

<style scoped>
body {
	font-family: Roboto, sans-serif;
}

header {
	max-height: 100vh;
	line-height: 1.5;
}

.logo {
	display: block;
	margin: 0 auto 2rem;
}

@media (width >= 1024px) {
	header {
		display: flex;
		place-items: center;
	}

	.logo {
		margin: 0 2rem 0 0;
	}

	header .wrapper {
		display: flex;
		flex-wrap: wrap;
		place-items: flex-start;
	}
}
</style>
