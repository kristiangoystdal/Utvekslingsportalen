<!--
	Small footnote shown wherever DBH (HK-dir) numbers are used: the source,
	licence and fetch date, plus optional notes (default slot).
-->
<template>
	<aside class="dbh-source" :aria-label="$t('dbh.aboutTitle')">
		<slot />
		<p>
			{{ $t("dbh.sourceNote", { date: formattedDate }) }}
			<a :href="source.url" target="_blank" rel="noopener">{{ source.name }}</a>,
			<a :href="source.licenseUrl" target="_blank" rel="noopener">{{ source.license }}</a>.
		</p>
	</aside>
</template>

<script>
export default {
	name: "DbhSource",
	props: {
		source: { type: Object, required: true },
		fetchedAt: { type: String, required: true },
	},
	computed: {
		formattedDate() {
			const date = new Date(`${this.fetchedAt}T00:00:00`);
			if (Number.isNaN(date.getTime())) return this.fetchedAt;
			return date.toLocaleDateString(this.$i18n.locale === "en" ? "en-GB" : "nb-NO", {
				day: "numeric",
				month: "short",
				year: "numeric",
			});
		},
	},
};
</script>

<style scoped>
.dbh-source {
	margin: 10px 0 0;
	font-size: 0.75rem;
	line-height: 1.5;
	color: #6b7280;
	text-align: left;
}

.dbh-source :deep(p) {
	margin: 0;
}

.dbh-source a {
	display: inline;
	margin: 0;
	padding: 0;
	color: inherit;
	text-decoration: underline;
}
</style>
