<!--
	"Om tallene" box shown wherever DBH (HK-dir) numbers are used: optional
	notes (default slot) and the source, table, licence and fetch date.
-->
<template>
	<aside class="dbh-source" :aria-label="$t('dbh.aboutTitle')">
		<div class="dbh-head">
			<v-icon size="18" class="dbh-icon">mdi-information-outline</v-icon>
			<span class="dbh-title">{{ $t("dbh.aboutTitle") }}</span>
		</div>

		<div v-if="$slots.default" class="dbh-notes">
			<slot />
		</div>

		<ul class="dbh-meta">
			<li>
				<a :href="source.url" target="_blank" rel="noopener" class="meta-pill meta-link">
					<v-icon size="14">mdi-database-outline</v-icon>
					{{ $t("dbh.source") }}: {{ source.name }}
					<v-icon size="12">mdi-open-in-new</v-icon>
				</a>
			</li>
			<li class="meta-pill">
				<v-icon size="14">mdi-table</v-icon>
				{{ $t("dbh.table", { table: source.table }) }}
			</li>
			<li>
				<a :href="source.licenseUrl" target="_blank" rel="noopener" class="meta-pill meta-link">
					<v-icon size="14">mdi-scale-balance</v-icon>
					{{ source.license }}
					<v-icon size="12">mdi-open-in-new</v-icon>
				</a>
			</li>
			<li class="meta-pill">
				<v-icon size="14">mdi-calendar</v-icon>
				{{ $t("dbh.fetched", { date: formattedDate }) }}
			</li>
		</ul>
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
	margin: 16px 0 0;
	padding: 14px 16px;
	border-radius: 12px;
	background: rgba(var(--third-color-rgb), 0.45);
	border-left: 3px solid rgb(var(--v-theme-primary));
	text-align: left;
}

.dbh-head {
	display: flex;
	align-items: center;
	gap: 6px;
	margin-bottom: 6px;
}

.dbh-icon {
	color: rgb(var(--v-theme-primary));
}

.dbh-title {
	font-weight: 600;
	font-size: 0.95rem;
	color: var(--first-color);
}

.dbh-notes {
	font-size: 0.85rem;
	line-height: 1.5;
	color: #4b5563;
}

.dbh-notes :deep(p) {
	margin: 0 0 4px;
}

.dbh-notes :deep(ul) {
	margin: 0;
	padding-left: 1.1rem;
}

.dbh-notes :deep(li) {
	margin-bottom: 2px;
}

.dbh-meta {
	list-style: none;
	display: flex;
	flex-wrap: wrap;
	gap: 6px;
	margin: 10px 0 0;
	padding: 0;
}

.meta-pill {
	display: inline-flex;
	align-items: center;
	gap: 5px;
	padding: 3px 10px;
	border-radius: 999px;
	background: #fff;
	border: 1px solid var(--third-color, #dbe2ef);
	font-size: 0.78rem;
	color: #4b5563;
	white-space: nowrap;
}

.meta-link {
	color: var(--second-color);
	text-decoration: none;
	transition: border-color 0.15s, background-color 0.15s;
}

.meta-link:hover,
.meta-link:focus-visible {
	border-color: rgb(var(--v-theme-primary));
	background: rgba(var(--v-theme-primary), 0.06);
}
</style>
