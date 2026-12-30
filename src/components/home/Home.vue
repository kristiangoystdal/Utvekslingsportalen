<template>
	<div>
		<!-- Hero: what the site does + search straight into the exchanges -->
		<section class="hero">
			<h1 class="page-title hero-title">{{ $t("homepage.heroTitle") }}</h1>
			<p class="hero-sub">
				{{ stats
					? $t("homepage.heroSub", { n: stats.exchanges.toLocaleString(locale) })
					: $t("homepage.heroSubLoading") }}
			</p>

			<form class="hero-search" role="search" @submit.prevent="search">
				<v-icon class="hero-search-icon" aria-hidden="true">mdi-magnify</v-icon>
				<input v-model="searchText" type="search" class="hero-search-input" role="combobox" autocomplete="off"
					aria-autocomplete="list" aria-controls="hero-suggestions" :aria-expanded="showSuggestions"
					:aria-activedescendant="highlighted >= 0 ? `hero-suggestion-${highlighted}` : undefined"
					:placeholder="$t('homepage.searchPlaceholder')" :aria-label="$t('homepage.searchPlaceholder')"
					@focus="searchFocused = true" @blur="searchFocused = false" @input="onSearchInput"
					@keydown.down.prevent="move(1)" @keydown.up.prevent="move(-1)" @keydown.esc="searchFocused = false" />
				<button type="submit" class="hero-search-button">{{ $t("homepage.searchButton") }}</button>
				<ul v-show="showSuggestions" id="hero-suggestions" class="hero-suggestions" role="listbox">
					<li v-for="(s, i) in matches" :id="`hero-suggestion-${i}`" :key="s.label" role="option"
						:aria-selected="i === highlighted" :class="{ highlighted: i === highlighted }"
						@mousedown.prevent="pick(s)">
						<span>{{ s.label }}</span>
						<span class="hero-suggestion-type">{{ s.type }}</span>
					</li>
				</ul>
			</form>

			<p v-if="popular.length" class="hero-popular">
				<span>{{ $t("homepage.popular") }}</span>
				<router-link v-for="item in popular" :key="item.search" class="filter-pill" :title="item.search"
					:to="{ name: 'Exchanges', query: { search: item.search } }" @click="track(item.event, item.params)">{{ item.label }}</router-link>
			</p>

			<p class="hero-share">
				{{ $t("homepage.shareQuestion") }}
				<router-link :to="{ path: '/profil', query: { tab: 'exchange' } }" @click="track('share_click', { from: 'home' })">
					{{ $t("homepage.shareLink") }}
				</router-link>
			</p>
		</section>

		<!-- Key numbers -->
		<ul v-if="stats" class="stats">
			<li v-for="stat in statItems" :key="stat.label" class="stat">
				<span class="stat-value">{{ stat.value.toLocaleString(locale) }}</span>
				<span class="stat-label">{{ stat.label }}</span>
			</li>
		</ul>

		<div class="box box-countries">
			<WorldMap :countries="countriesToHighlight" />
		</div>

		<div class="top-lists">
			<div class="top-countries-and-top-study-programs">
				<h3>{{ $t("homepage.topCountries") }}</h3>
				<BarChart :items="topCountriesTranslated" />
			</div>

			<div class="top-countries-and-top-study-programs">
				<h3>{{ $t("homepage.topStudyPrograms") }}</h3>
				<BarChart :items="topStudyPrograms" />
			</div>
		</div>

		<div class="stats-link-wrap">
			<router-link class="stats-link" :to="{ name: 'Statistics' }">
				{{ $t("homepage.seeStatistics") }}
				<v-icon size="small">mdi-arrow-right</v-icon>
			</router-link>
		</div>

		<ExploreLinks />
	</div>
</template>

<script>
import ExploreLinks from "../destinations/ExploreLinks.vue";
import { defineAsyncComponent } from "vue";
import countriesInformation from "../../data/countriesInformation.json";
import { db, auth } from "../../js/firebaseConfig.js";
import { getFlagUrl } from '../../js/i18nHelpers';

import { getExchangesData } from "../../js/exchangesCache";
import { track } from "../../js/analytics.js";
import { buildSuggestions, filterSuggestions, shortStudy } from "../../js/homeSuggestions.js";
import { getExchangeIdsWithCourses } from "../../js/coursesCache";

// Destination universities of an exchange (two when the semesters were split).
function destinationUniversities(exchange) {
	const unis = [];
	if (exchange.university) unis.push(exchange.university);
	if (exchange.sameUniversity === false && exchange.secondUniversity && exchange.secondUniversity !== "null") {
		unis.push(exchange.secondUniversity);
	}
	return unis;
}

function topN(counts, n) {
	return Object.entries(counts)
		.sort((a, b) => b[1] - a[1])
		.slice(0, n)
		.map(([name, count]) => ({ name, count }));
}

const WorldMap = defineAsyncComponent(() => import("./WorldMap.vue"));
const BarChart = defineAsyncComponent(() => import("./BarChart.vue"));

export default {
	name: "App",
	components: { ExploreLinks,
		WorldMap,
		BarChart,
	},
	setup() {
		const user = auth.currentUser;
		return { user };
	},
	data() {
		return {
			countriesToHighlight: [],
			stats: null,
			searchText: "",
			searchFocused: false,
			highlighted: -1,
			searchValues: { countries: [], universities: [], studies: [] },
			topCountries: [],
			topUniversities: [],
			topStudyPrograms: [],
			countriesInfo: countriesInformation,
		};
	},
	mounted() {
		this.getValuesFromDatabase();
	},
	computed: {
		locale() {
			return this.$i18n.locale === "en" ? "en-GB" : "nb-NO";
		},
		// Two countries, universities and studies, mixed in one row.
		popular() {
			const countries = this.topCountries.slice(0, 2).map(({ name }) => {
				const country = this.$t(`countries.${name}`);
				return { label: country, search: country, event: "popular_country", params: { country } };
			});
			const universities = this.topUniversities.slice(0, 2).map(({ name }) => ({
				label: name, search: name, event: "popular_university", params: { university: name },
			}));
			// Same programme at different levels gives the same short name.
			const studies = [];
			for (const { name } of this.topStudyPrograms) {
				const label = shortStudy(name);
				if (studies.length < 2 && !studies.some((s) => s.label === label)) {
					studies.push({ label, search: name, event: "popular_study", params: { study: name } });
				}
			}
			return [0, 1].flatMap((i) => [countries[i], universities[i], studies[i]]).filter(Boolean);
		},
		matches() {
			const suggestions = buildSuggestions(
				{
					...this.searchValues,
					countries: this.searchValues.countries.map((c) => this.$t(`countries.${c}`)),
				},
				{
					country: this.$t("database.country"),
					university: this.$t("database.university"),
					study: this.$t("database.study"),
				},
			);
			return filterSuggestions(suggestions, this.searchText);
		},
		showSuggestions() {
			return this.searchFocused && this.matches.length > 0;
		},
		statItems() {
			return [
				{ value: this.stats.exchanges, label: this.$t("homepage.statExchanges") },
				{ value: this.stats.countries, label: this.$t("homepage.statCountries") },
				{ value: this.stats.universities, label: this.$t("homepage.statUniversities") },
				{ value: this.stats.studyPrograms, label: this.$t("homepage.statStudyPrograms") },
			];
		},
		topCountriesTranslated() {
			return this.topCountries.map((country) => {
				return {
					name: this.$t(`countries.${country.name}`),
					count: country.count,
				};
			});
		}
	},
	methods: {
		async getValuesFromDatabase() {
			try {
				const [exchanges, idsWithCourses] = await Promise.all([
					getExchangesData(),
					getExchangeIdsWithCourses(),
				]);

				if (!exchanges || Object.keys(exchanges).length === 0) {
					console.error("No data available");
					return;
				}

				const countriesSet = new Set();
				const countriesCount = {};
				const studyProgramsCount = {};
				const allCountries = new Set();
				const allUniversities = new Set();

				// Count the same exchanges as the exchange table: only those with
				// at least one course.
				const exchangesList = Object.entries(exchanges)
					.filter(([id]) => !idsWithCourses || idsWithCourses.has(id))
					.map(([, exchange]) => exchange);

				for (const exchange of exchangesList) {
					if (exchange.country) allCountries.add(exchange.country);
					if (exchange.secondCountry && exchange.secondCountry !== "null") allCountries.add(exchange.secondCountry);
					destinationUniversities(exchange).forEach((uni) => allUniversities.add(uni));

					const semesters = exchange.semesters || [];
					const hasAutumnCourses = semesters.includes("Høst");
					const hasSpringCourses = semesters.includes("Vår");
					const hasSummerCourses = semesters.includes("Sommer");

					const hasMultipleSemesters =
						[hasAutumnCourses, hasSpringCourses, hasSummerCourses].filter(Boolean).length >= 2;

					const hasAnyCourses =
						hasAutumnCourses || hasSpringCourses || hasSummerCourses;

					if (hasMultipleSemesters) {
						if (!exchange.sameUniversity && exchange.secondCountry && exchange.secondCountry !== "null") {
							countriesSet.add(exchange.secondCountry);
							countriesCount[exchange.secondCountry] = (countriesCount[exchange.secondCountry] || 0) + 1;
						}

						if (exchange.country) {
							countriesSet.add(exchange.country);
							countriesCount[exchange.country] = (countriesCount[exchange.country] || 0) + 1;
						}
					} else if (hasAnyCourses) {
						if (exchange.country) {
							countriesSet.add(exchange.country);
							countriesCount[exchange.country] = (countriesCount[exchange.country] || 0) + 1;
						}
					}

					if (exchange.study) {
						studyProgramsCount[exchange.study] = (studyProgramsCount[exchange.study] || 0) + 1;
					}
				}

				this.stats = {
					exchanges: exchangesList.length,
					countries: allCountries.size,
					universities: allUniversities.size,
					studyPrograms: Object.keys(studyProgramsCount).length,
				};

				this.searchValues = {
					countries: [...allCountries],
					universities: [...allUniversities],
					studies: Object.keys(studyProgramsCount),
				};

				const universityCount = {};
				for (const exchange of exchangesList) {
					for (const uni of destinationUniversities(exchange)) {
						const name = uni.split("(")[0].trim();
						universityCount[name] = (universityCount[name] || 0) + 1;
					}
				}
				this.topUniversities = topN(universityCount, 2);
				this.topCountries = topN(countriesCount, 10);
				this.topStudyPrograms = topN(studyProgramsCount, 10);

				this.countriesToHighlight = Array.from(countriesSet).map((countryName) => ({
					name: countryName,
					count: countriesCount[countryName],
				}));
			} catch (error) {
				console.error("Error fetching values from database:", error);
			}
		},
		onSearchInput() {
			this.searchFocused = true;
			this.highlighted = -1;
		},
		move(step) {
			const last = this.matches.length - 1;
			this.highlighted = Math.max(-1, Math.min(last, this.highlighted + step));
		},
		pick(suggestion) {
			track("home_search", { search_term: suggestion.label });
			this.$router.push({ name: "Exchanges", query: { search: suggestion.label } });
		},
		search() {
			if (this.showSuggestions && this.matches[this.highlighted]) {
				this.pick(this.matches[this.highlighted]);
				return;
			}
			const text = this.searchText.trim();
			if (text) track("home_search", { search_term: text });
			this.$router.push(text ? { name: "Exchanges", query: { search: text } } : { name: "Exchanges" });
		},
		goToRoute(route) {
			this.$router.push(route);
		},
		getFlagUrl,
		track
	},
};
</script>

<style scoped>
/* Box Styles */
.box {
	border-radius: 10px;
	padding: 15px;
	margin: 15px auto;
	font-size: 16px;
	width: fit-content;
	max-width: 90%;
}

.box-countries {
	width: 100%;
	height: 100%;
	/* Matches WorldMap's own aspect-ratio so this reserves its final height
	   immediately, before the async WorldMap chunk loads and mounts —
	   otherwise the box collapses to 0 height and reflows everything below
	   it once the map appears. */
	aspect-ratio: 16 / 9;
}

.top-countries-and-top-study-programs {
	display: flex;
	flex-direction: column;
	align-items: center;
	text-align: center;

	width: 100%;
	max-width: 1000px;
	margin: 25px auto;
	/* mindre luft */
	padding: 10px 0 20px 0;
	/* minimal padding */

	/* Reserves space for the async BarChart (400px chart + heading) so
	   the page doesn't reflow once that chunk loads and mounts. */
	min-height: 460px;
}


@media screen and (max-width: 600px) {
	.btn {
		width: 100% !important;
	}

	.top-countries-and-top-study-programs {
		margin: 10px auto;
		padding: 0;
		position: relative;
		z-index: 10;
		pointer-events: auto;
	}


	.top-countries-and-top-study-programs h3 {
		font-size: 1.3rem;
	}
}

/* Key numbers */
.stats {
	list-style: none;
	display: grid;
	grid-template-columns: repeat(4, 1fr);
	gap: 12px;
	max-width: 900px;
	margin: 10px auto 24px;
	padding: 0;
}

.stat {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding: 14px 8px;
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

/* Top lists side by side on wide screens */
.top-lists {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 24px;
	max-width: 1200px;
	margin: 0 auto;
}

@media (max-width: 960px) {
	.top-lists {
		grid-template-columns: 1fr;
		gap: 0;
	}
}

@media (max-width: 600px) {
	.stats {
		grid-template-columns: repeat(2, 1fr);
		gap: 8px;
	}

	.stat-value {
		font-size: 1.4rem;
	}
}

/* Link to the DBH statistics page */
.stats-link-wrap {
	text-align: center;
}

.stats-link {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	margin: 0 auto 24px;
	padding: 8px 16px;
	border-radius: 999px;
	border: 1px solid var(--third-color, #dbe2ef);
	background: #fff;
	color: var(--second-color);
	font-weight: 500;
	text-decoration: none;
	transition: border-color 0.15s;
}

.stats-link:hover {
	border-color: rgb(var(--v-theme-primary));
}

/* Hero */
.hero {
	max-width: 760px;
	margin: 8px auto 28px;
	text-align: center;
}

.hero-title {
	margin: 0 0 8px;
	line-height: 1.15;
	text-wrap: balance;
}

.hero-sub {
	margin: 0 0 20px;
	color: var(--second-color);
	font-size: 1.05rem;
}

.hero-search {
	position: relative;
	display: flex;
	align-items: center;
	gap: 8px;
	padding: 6px 6px 6px 16px;
	border-radius: 999px;
	background: #fff;
	border: 1px solid var(--third-color, #dbe2ef);
	box-shadow: 0 6px 24px rgba(17, 45, 78, 0.08);
}

.hero-search:focus-within {
	border-color: rgb(var(--v-theme-primary));
}

.hero-search-icon {
	color: #6b7280;
}

.hero-search-input {
	flex: 1;
	min-width: 0;
	padding: 10px 4px;
	border: none;
	outline: none;
	background: transparent;
	font-size: 1rem;
	color: var(--first-color);
}

.hero-search-button {
	padding: 10px 22px;
	border-radius: 999px;
	border: none;
	background: rgb(var(--v-theme-primary));
	color: #fff;
	font-weight: 600;
	cursor: pointer;
}

.hero-search-button:hover {
	background: var(--first-color);
}

.hero-search-button:focus-visible {
	outline: 2px solid var(--first-color);
	outline-offset: 2px;
}

.hero-suggestions {
	position: absolute;
	top: calc(100% + 6px);
	left: 0;
	right: 0;
	z-index: 20;
	margin: 0;
	padding: 6px 0;
	list-style: none;
	text-align: left;
	background: #fff;
	border: 1px solid var(--third-color, #dbe2ef);
	border-radius: 16px;
	box-shadow: 0 10px 30px rgba(17, 45, 78, 0.14);
}

.hero-suggestions li {
	display: flex;
	justify-content: space-between;
	gap: 12px;
	padding: 9px 18px;
	cursor: pointer;
	color: var(--first-color);
}

.hero-suggestions li:hover,
.hero-suggestions li.highlighted {
	background: rgba(var(--third-color-rgb), 0.6);
}

.hero-suggestion-type {
	flex-shrink: 0;
	font-size: 0.8rem;
	color: #6b7280;
}

.hero-popular {
	display: flex;
	flex-wrap: wrap;
	justify-content: center;
	align-items: center;
	gap: 6px;
	margin: 14px 0 0;
	font-size: 0.875rem;
	color: #4b5563;
}

.hero-share {
	margin: 16px 0 0;
	font-size: 0.95rem;
	color: #4b5563;
}

.hero-share a {
	font-weight: 600;
	text-decoration: underline;
	text-underline-offset: 3px;
}

@media (max-width: 600px) {
	.hero {
		margin-bottom: 20px;
	}

	.hero-title {
		font-size: 1.6rem;
	}

	.hero-sub {
		font-size: 0.95rem;
		margin-bottom: 14px;
	}

	.hero-search {
		padding-left: 12px;
	}

	.hero-search-button {
		padding: 10px 16px;
	}
}
</style>
