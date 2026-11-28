<template>
	<div class="not-found">
		<v-icon size="64" class="not-found-icon">mdi-map-marker-question-outline</v-icon>
		<h1 class="page-title">{{ $t("errors.missingPageTitle") }}</h1>
		<p>{{ $t("errors.missingPageText") }}</p>
		<div class="not-found-actions">
			<v-btn to="/utvekslinger" class="btn btn-primary">{{ $t("errors.missingPageSearch") }}</v-btn>
			<v-btn to="/" variant="text" class="not-found-home">{{ $t("errors.missingPageButton") }}</v-btn>
		</div>
	</div>
</template>

<script>
export default {
	name: "NotFound",
};
</script>

<style scoped>
.not-found {
	display: flex;
	flex-direction: column;
	align-items: center;
	max-width: 520px;
	margin: 48px auto;
	padding: 32px 24px;
	text-align: center;
}

.not-found-icon {
	color: rgb(var(--v-theme-primary));
	margin-bottom: 8px;
}

.not-found p {
	margin: 8px 0 20px;
	color: var(--second-color);
}

.not-found-actions {
	display: flex;
	flex-wrap: wrap;
	justify-content: center;
	gap: 8px;
}

.not-found-home {
	color: var(--second-color);
}
</style>
