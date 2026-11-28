<!--
	Exchange statistics from DBH (HK-dir): most visited universities and
	countries, filterable by Norwegian institution. Only DBH numbers here;
	they are kept apart from what students share in the portal.
-->
<template>
	<div class="statistics-page">
		<h1 class="page-title">{{ $t("statistics.title") }}</h1>
		<p class="page-summary">{{ $t("statistics.intro") }}</p>

		<p v-if="error" class="muted">{{ $t("statistics.loadError") }}</p>
		<v-skeleton-loader v-else-if="!data" type="article" class="mx-auto" max-width="900" />

		<template v-else>
			<!-- Institution filter: portal institutions as pills, the rest in a menu -->
			<div class="scope-filter" role="group" :aria-label="$t('statistics.institutionFilter')">
				<span class="scope-label">{{ $t("statistics.institutionFilter") }}</span>
				<div class="scope-pills">
					<button v-for="item in pillItems" :key="item.value" type="button" class="scope-pill"
						:class="{ active: scope === item.value }" :aria-pressed="scope === item.value"
						:title="item.title" @click="scope = item.value">
						{{ item.label }}
					</button>
					<v-menu v-if="otherItems.length" location="bottom end" max-height="360">
						<template #activator="{ props }">
							<button type="button" class="scope-pill" :class="{ active: otherSelected }" v-bind="props">
								{{ otherSelected ? otherSelected.label : $t("statistics.moreInstitutions") }}
								<v-icon size="16">mdi-chevron-down</v-icon>
							</button>
						</template>
						<v-list density="compact">
							<v-list-item v-for="item in otherItems" :key="item.value" :active="scope === item.value"
								@click="scope = item.value">
								<v-list-item-title>{{ item.label }}</v-list-item-title>
							</v-list-item>
						</v-list>
					</v-menu>
				</div>
				<p v-if="selectedFullName" class="scope-name">{{ selectedFullName }}</p>
			</div>

			<!-- Overview: key numbers + per year -->
			<section class="section overview">
				<ul class="stats">
					<li v-for="stat in statItems" :key="stat.label" class="stat">
						<span class="stat-value">{{ stat.value }}</span>
						<span class="stat-label">{{ stat.label }}</span>
					</li>
				</ul>
				<div class="overview-chart">
					<h3 class="section-title">{{ $t("statistics.perYear") }}</h3>
					<YearChart :years="years" :label="$t('statistics.perYear')" />
				</div>
			</section>

			<div class="top-lists">
				<section class="section">
					<h3 class="section-title">{{ $t("statistics.topUniversities") }}</h3>
					<BarChart v-if="universityItems.length" :items="universityItems" />
					<p v-else class="muted">{{ $t("statistics.noneToShow") }}</p>
					<v-btn v-if="canShowMore('universities')" variant="text" class="show-more"
						@click="expanded.universities = true">{{ $t("statistics.showMore") }}</v-btn>
				</section>

				<section class="section">
					<h3 class="section-title">{{ $t("statistics.topCountries") }}</h3>
					<BarChart v-if="countryItems.length" :items="countryItems" />
					<p v-else class="muted">{{ $t("statistics.noneToShow") }}</p>
					<v-btn v-if="canShowMore('countries')" variant="text" class="show-more"
						@click="expanded.countries = true">{{ $t("statistics.showMore") }}</v-btn>
				</section>
			</div>

			<DbhSource :source="data.stats.source" :fetched-at="data.stats.fetchedAt">
				<ul>
					<li>{{ $t("statistics.noteMeasure") }}</li>
					<li>{{ $t("statistics.noteHidden") }}</li>
					<li>{{ $t("statistics.noteSeparate") }}</li>
				</ul>
			</DbhSource>
		</template>
	</div>
</template>

<script>
import countriesInformation from "../../data/countriesInformation.json";
import BarChart from "../home/BarChart.vue";
import YearChart from "../common/YearChart.vue";
import DbhSource from "../common/DbhSource.vue";
import dbhFormat from "../../mixins/dbhFormat";
import {
	loadDbhData,
	institutionOptions,
	topUniversities,
	topCountries,
	destinationCounts,
} from "../../js/dbhStats";

const SHORT = 10;
const LONG = 25;
const EXTRA_COUNTRY_CODES = { "Costa Rica": "CR", Palestine: "PS" };

// Country code -> portal country key (English name used in the database).
const PORTAL_COUNTRY_BY_CODE = Object.fromEntries(
	Object.entries({ ...countriesInformation.countryCodes.en, ...EXTRA_COUNTRY_CODES }).map(([name, code]) => [code, name]),
);

export default {
	name: "Statistics",
	components: { BarChart, YearChart, DbhSource },
	mixins: [dbhFormat],
	data() {
		return {
			data: null,
			error: false,
			expanded: { universities: false, countries: false },
		};
	},
	computed: {
		scope: {
			get() {
				const wanted = this.$route.query.institusjon;
				return wanted && this.data?.stats.scopes[wanted] ? wanted : "all";
			},
			set(value) {
				const query = { ...this.$route.query };
				if (!value || value === "all") delete query.institusjon;
				else query.institusjon = value;
				this.$router.replace({ query });
			},
		},
		options() {
			return this.data ? institutionOptions(this.data) : [];
		},
		pillItems() {
			return [
				{ value: "all", label: this.$t("statistics.allInstitutions"), title: "" },
				...this.options.filter((o) => o.inPortal).map((o) => ({ value: o.key, label: o.key, title: o.name })),
			];
		},
		otherItems() {
			return this.options.filter((o) => !o.inPortal).map((o) => ({ value: o.key, label: o.name }));
		},
		otherSelected() {
			return this.otherItems.find((o) => o.value === this.scope) || null;
		},
		selectedFullName() {
			const option = this.options.find((o) => o.key === this.scope && o.inPortal);
			if (!option) return "";
			return option.includes?.length ? `${option.name} (${this.$t("statistics.including")} ${option.includes.join(", ")})` : option.name;
		},
		scopeData() {
			return this.data.stats.scopes[this.scope];
		},
		years() {
			return this.data.stats.years.map((year, i) => ({
				year,
				value: this.scopeData.total[i + 1],
				atLeast: false,
			}));
		},
		statItems() {
			const counts = destinationCounts(this.data, this.scope);
			const range = `${this.data.stats.years[0]}–${this.data.stats.years.at(-1)}`;
			return [
				{
					label: this.$t("statistics.statStays", { range }),
					value: this.formatDbhValue({ value: this.scopeData.total[0], atLeast: false }, true),
				},
				{ label: this.$t("statistics.statCountries"), value: counts.countries.toLocaleString(this.numberLocale) },
				{ label: this.$t("statistics.statUniversities"), value: counts.universities.toLocaleString(this.numberLocale) },
			];
		},
		allUniversities() {
			return topUniversities(this.data, this.scope, LONG + 1);
		},
		allCountries() {
			return topCountries(this.data, this.scope, LONG + 1);
		},
		universityItems() {
			const limit = this.expanded.universities ? LONG : SHORT;
			return this.allUniversities.slice(0, limit).map((u) => ({
				key: u.keys[0],
				name: u.portal ? u.portal.university : u.dbhName,
				sublabel: this.countryName(u.countryCode, u.dbhName),
				count: u.value,
				display: this.formatDbhValue(u),
				to: u.portal
					? { name: "University", params: { country: u.portal.country, university: u.portal.university } }
					: null,
			}));
		},
		countryItems() {
			const limit = this.expanded.countries ? LONG : SHORT;
			return this.allCountries.slice(0, limit).map((c) => {
				const name = this.countryName(c.countryCode, c.dbhName);
				return {
					key: c.countryCode,
					name,
					count: c.value,
					display: this.formatDbhValue(c),
					// Countries in the portal link to the exchange search.
					to: PORTAL_COUNTRY_BY_CODE[c.countryCode] ? undefined : null,
				};
			});
		},
	},
	watch: {
		scope() {
			this.expanded = { universities: false, countries: false };
		},
	},
	async mounted() {
		try {
			this.data = await loadDbhData();
		} catch (error) {
			console.error("Could not load DBH stats:", error);
			this.error = true;
		}
	},
	methods: {
		canShowMore(list) {
			if (this.expanded[list]) return false;
			const all = list === "universities" ? this.allUniversities : this.allCountries;
			return all.length > SHORT;
		},
		countryName(code, fallback) {
			const key = PORTAL_COUNTRY_BY_CODE[code];
			if (key) {
				const translated = this.$t(`countries.${key}`);
				if (translated !== `countries.${key}`) return translated;
			}
			try {
				const name = new Intl.DisplayNames([this.$i18n.locale === "en" ? "en" : "nb"], { type: "region" }).of(code);
				if (name && name !== code) return name;
			} catch {
				// Unknown code: fall through to the DBH name.
			}
			return fallback || code;
		},
	},
};
</script>

<style scoped>
.statistics-page {
	max-width: 1200px;
	margin: 0 auto;
	padding: 0 16px 32px;
}

.scope-filter {
	margin: 20px 0 16px;
	text-align: left;
}

.scope-label {
	display: block;
	margin-bottom: 6px;
	font-size: 0.85rem;
	font-weight: 600;
	color: #4b5563;
}

.scope-pills {
	display: flex;
	flex-wrap: wrap;
	gap: 6px;
}

.scope-pill {
	display: inline-flex;
	align-items: center;
	gap: 2px;
	padding: 6px 14px;
	border-radius: 999px;
	border: 1px solid var(--third-color, #dbe2ef);
	background: #fff;
	color: var(--first-color);
	font-size: 0.875rem;
	font-weight: 500;
	line-height: 1.2;
	cursor: pointer;
	transition: background-color 0.15s, border-color 0.15s, color 0.15s;
}

.scope-pill:hover {
	border-color: rgb(var(--v-theme-primary));
}

.scope-pill:focus-visible {
	outline: 2px solid rgb(var(--v-theme-primary));
	outline-offset: 2px;
}

.scope-pill.active {
	background: rgb(var(--v-theme-primary));
	border-color: rgb(var(--v-theme-primary));
	color: #fff;
}

.scope-name {
	margin: 8px 0 0;
	font-size: 0.85rem;
	color: var(--second-color);
}

.overview {
	display: grid;
	grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
	gap: 28px;
	align-items: center;
}

.stats {
	list-style: none;
	display: grid;
	grid-template-columns: 1fr;
	gap: 10px;
	margin: 0;
	padding: 0;
}

.stat {
	display: flex;
	align-items: baseline;
	gap: 10px;
	padding: 12px 16px;
	border-radius: 12px;
	background: rgba(var(--third-color-rgb), 0.6);
}

.stat-value {
	font-size: 1.8rem;
	font-weight: 700;
	line-height: 1.1;
	color: var(--first-color);
	font-variant-numeric: tabular-nums;
}

.stat-label {
	font-size: 0.9rem;
	color: var(--second-color);
}

.section {
	margin: 16px 0;
	padding: 18px;
	border-radius: 12px;
	border: 1px solid var(--third-color, #dbe2ef);
	background: #fff;
	text-align: left;
}

.section-title {
	margin: 0 0 12px;
	font-size: 1.15rem;
	color: var(--first-color);
}

.top-lists {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 16px;
}

.top-lists .section {
	margin: 0;
}

.show-more {
	margin-top: 4px;
	color: var(--second-color);
}

.muted {
	color: #6b7280;
}

.small {
	font-size: 0.85rem;
}

@media (max-width: 960px) {
	.top-lists,
	.overview {
		grid-template-columns: 1fr;
	}

	.overview {
		gap: 16px;
	}

	.stats {
		grid-template-columns: repeat(3, 1fr);
	}

	.stat {
		flex-direction: column;
		align-items: center;
		gap: 0;
		text-align: center;
		padding: 12px 6px;
	}
}

@media (max-width: 600px) {
	.statistics-page {
		padding: 0 8px 24px;
	}

	.section {
		padding: 14px;
	}

	.stats {
		gap: 6px;
	}

	/* One scrollable row of pills instead of many wrapped lines */
	.scope-pills {
		flex-wrap: nowrap;
		overflow-x: auto;
		padding-bottom: 4px;
		margin: 0 -8px;
		padding-left: 8px;
		padding-right: 8px;
		scrollbar-width: none;
	}

	.scope-pill {
		flex-shrink: 0;
	}

	.stat-value {
		font-size: 1.3rem;
	}

	.stat-label {
		font-size: 0.8rem;
	}
}
</style>
