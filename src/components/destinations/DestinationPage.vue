<!--
	One country (/land/:slug) or one Norwegian institution (/skole/:slug):
	DBH (HK-dir) numbers and the course swaps students have shared. As on the
	university pages, DBH numbers are never added to the portal's own counts.
-->
<template>
	<div class="destination-page" :class="{ 'no-courses': noCourses }">
		<router-link class="back-link" :to="{ name: isSchool ? 'Schools' : 'Countries' }">
			<v-icon size="small">mdi-arrow-left</v-icon>
			{{ $t(isSchool ? "destination.allSchools" : "destination.allCountries") }}
		</router-link>

		<div v-if="!item" class="section">
			<p>{{ $t("destination.notFound") }}</p>
		</div>

		<template v-else>
			<header>
				<h1>{{ heading }}</h1>
				<p v-if="total" class="intro">
					{{ $t(isSchool ? "destination.schoolIntro" : "destination.countryIntro",
						{ name: displayName, n: formatDbhValue(total, true), from: yearRange[0], to: yearRange[1] }) }}
				</p>
			</header>

			<section class="section courses-section">
				<h2>{{ $t("destination.coursesHeading") }}</h2>
				<p v-if="portalLoading" class="muted">…</p>
				<p v-else-if="portalError" class="muted">{{ $t("destination.coursesError") }}</p>
				<p v-else-if="!courses.length" class="muted">{{ $t("destination.noCourses") }}</p>
				<template v-else>
					<ul class="course-list">
						<li v-for="c in shownCourses" :key="c.key">
							<div class="course-home">
								<strong>{{ [c.code, c.name].filter(Boolean).join(" ") }}</strong>
								<span v-if="!isSchool && c.homeUniversity" class="muted small" :title="c.homeUniversity">{{ shortSchool(c.homeUniversity) }}</span>
							</div>
							<div v-for="t in c.taken.slice(0, 3)" :key="t.name + t.university" class="course-taken">
								→ {{ t.name }}<span class="muted"> · </span>
								<router-link v-if="isKnown(t)" class="uni-link" :to="{ name: 'University', params: { country: t.country, university: t.university } }">{{ t.university }}</router-link>
								<span v-else class="muted">{{ t.university }}</span>
							</div>
						</li>
					</ul>
					<v-btn v-if="courses.length > shownCourses.length" class="more-btn" variant="text" color="primary" @click="showAll = true">
						{{ $t("destination.showAll", { n: courses.length }) }}
					</v-btn>
				</template>
				<v-btn class="share-btn" color="primary" :to="{ path: '/profil', query: { tab: 'exchange' } }">
					{{ $t("destination.share") }}
				</v-btn>
			</section>

			<section v-if="universities.length" class="section universities-section">
				<h2>{{ $t("destination.universitiesHeading") }}</h2>
				<ol class="rank-list">
					<li v-for="u in universities" :key="u.label">
						<router-link v-if="u.to" :to="u.to">{{ u.label }}</router-link>
						<span v-else>{{ u.label }}</span>
						<span class="value">{{ formatDbhValue(u) }}</span>
					</li>
				</ol>
			</section>

			<section v-if="related.length" class="section">
				<h2>{{ $t(isSchool ? "destination.countriesHeading" : "destination.schoolsHeading") }}</h2>
				<ol class="rank-list">
					<li v-for="r in related" :key="r.label">
						<router-link v-if="r.to" :to="r.to">{{ r.label }}</router-link>
						<span v-else>{{ r.label }}</span>
						<span class="value">{{ formatDbhValue(r) }}</span>
					</li>
				</ol>
			</section>

			<section v-if="total" class="section">
				<h2>{{ $t("university.perYear") }}</h2>
				<YearChart :years="years" :label="$t('university.perYear')" />
				<DbhSource :source="dbhData.stats.source" :fetched-at="dbhData.stats.fetchedAt" />
			</section>

		</template>
	</div>
</template>

<script>
import universitiesData from "../../data/universities.json";
import DbhSource from "../common/DbhSource.vue";
import YearChart from "../common/YearChart.vue";
import dbhFormat from "../../mixins/dbhFormat";
import { setNoIndex } from "../../js/pageMeta";
import { loadDbhData, topUniversities, topCountries, combineEntries } from "../../js/dbhStats";
import { getExchangesData } from "../../js/exchangesCache";
import { getCoursesData } from "../../js/coursesCache";
import { COUNTRIES, SCHOOLS, countryBySlug, schoolBySlug, courseSwaps, groupByHomeCourse, slugify } from "../../js/destinations";

export default {
	name: "DestinationPage",
	components: { DbhSource, YearChart },
	mixins: [dbhFormat],
	data() {
		return { dbhData: null, swaps: [], portalLoading: true, portalError: false, showAll: false };
	},
	computed: {
		isSchool() {
			return this.$route.name === "School";
		},
		item() {
			const { slug } = this.$route.params;
			return this.isSchool ? schoolBySlug(slug) : countryBySlug(slug);
		},
		displayName() {
			if (!this.item) return "";
			return this.isSchool ? this.item.key : this.countryName(this.item.key);
		},
		heading() {
			return this.$t(this.isSchool ? "destination.schoolTitle" : "destination.countryTitle", { name: this.displayName });
		},
		// DBH entry for this page: [period total, ...per year], or null.
		entry() {
			if (!this.dbhData || !this.item) return null;
			const scopes = this.dbhData.stats.scopes;
			if (!this.isSchool) return scopes.all.countries[this.item.code] || null;
			const s = scopes[this.item.key];
			return s ? s.total : null;
		},
		yearRange() {
			const years = this.dbhData?.stats.years || [2021, 2025];
			return [years[0], years[years.length - 1]];
		},
		total() {
			if (!this.entry?.[0]) return null; // 0 = none, null = too few to show
			return { value: this.entry[0], atLeast: false };
		},
		years() {
			return this.dbhData.stats.years.map((year, i) => ({ year, value: this.entry[i + 1], atLeast: false }));
		},
		universities() {
			if (!this.dbhData || !this.item) return [];
			const scope = this.isSchool ? this.item.key : "all";
			return topUniversities(this.dbhData, scope, this.isSchool ? 10 : 1000)
				.filter((u) => this.isSchool || u.countryCode === this.item.code)
				.slice(0, 5)
				.map((u) => ({
					label: u.portal ? universitiesData.universities[u.portal.country][u.portal.university].original_name : u.dbhName,
					to: u.portal ? { name: "University", params: u.portal } : null,
					value: u.value,
					atLeast: u.atLeast,
				}));
		},
		// School page: top countries. Country page: which schools send students.
		related() {
			if (!this.dbhData || !this.item) return [];
			if (this.isSchool) {
				return topCountries(this.dbhData, this.item.key, 5).map((row) => {
					const country = COUNTRIES.find((c) => c.code === row.countryCode);
					return {
						label: country ? this.countryName(country.key) : row.dbhName,
						to: country ? { name: "Country", params: { slug: country.slug } } : null,
						value: row.value,
						atLeast: false,
					};
				});
			}
			const rows = [];
			for (const [key, info] of Object.entries(this.dbhData.stats.institutions)) {
				const entry = this.dbhData.stats.scopes[key]?.countries[this.item.code];
				if (!entry) continue;
				const [total] = combineEntries([entry], 1);
				if (!total.value) continue;
				rows.push({
					label: info.inPortal ? key : info.name,
					to: info.inPortal ? { name: "School", params: { slug: slugify(key) } } : null,
					...total,
				});
			}
			return rows.sort((a, b) => b.value - a.value).slice(0, 5);
		},
		courses() {
			if (!this.item) return [];
			return groupByHomeCourse(this.swaps.filter((s) => this.isSchool
				? s.homeUniversity === this.item.fullName
				: s.country === this.item.key));
		},
		// With nothing shared yet, the page leads with the universities instead.
		noCourses() {
			return !this.portalLoading && !this.portalError && !this.courses.length && this.universities.length > 0;
		},
		shownCourses() {
			return this.showAll ? this.courses : this.courses.slice(0, 8);
		},
	},
	watch: {
		"$route.params.slug"() {
			this.showAll = false;
			this.setTitle();
		},
		courses() {
			this.updateRobots();
		},
		dbhData() {
			this.updateRobots();
		},
		total() {
			this.updateRobots();
		},
		portalLoading() {
			this.updateRobots();
		},
		"$i18n.locale"() {
			this.setTitle();
		},
	},
	mounted() {
		this.setTitle();
		this.load();
	},
	methods: {
		isKnown({ country, university }) {
			return !!universitiesData.universities[country]?.[university];
		},
		// A page with neither DBH numbers nor shared courses is no use as a search result.
		updateRobots() {
			const empty = !!this.item && !!this.dbhData && !this.portalLoading && !this.portalError
				&& !this.total && !this.courses.length;
			setNoIndex(empty);
		},
		shortSchool(fullName) {
			return SCHOOLS.find((s) => s.fullName === fullName)?.key || fullName;
		},
		countryName(key) {
			const path = `countries.${key}`;
			const name = this.$t(path);
			return name === path ? key : name;
		},
		setTitle() {
			if (!this.item) return;
			const type = this.isSchool ? "school" : "country";
			const params = { name: this.displayName };
			document.title = this.$t(`seo.${type}.title`, params);
			document.querySelector("meta[name='description']")?.setAttribute("content", this.$t(`seo.${type}.description`, params));
		},
		async load() {
			loadDbhData()
				.then((data) => { this.dbhData = data; })
				.catch((error) => console.error("Could not load DBH stats:", error));
			try {
				const [exchanges, courses] = await Promise.all([getExchangesData(), getCoursesData()]);
				this.swaps = courseSwaps(exchanges, courses);
			} catch (error) {
				console.error("Could not load exchanges:", error);
				this.portalError = true;
			} finally {
				this.portalLoading = false;
			}
		},
	},
};
</script>

<style scoped>
.destination-page {
	max-width: 900px;
	margin: 0 auto;
	padding: 8px 16px 32px;
	text-align: left;
}
.no-courses {
	display: flex;
	flex-direction: column;
}
.no-courses > * {
	order: 3;
}
.no-courses > .back-link {
	order: 0;
	align-self: flex-start;
}
.no-courses > header {
	order: 1;
}
.no-courses > .universities-section {
	order: 2;
}
.no-courses > .section {
	margin: 8px 0;
}
.back-link {
	display: inline-flex;
	align-items: center;
	gap: 4px;
	margin: 8px 0 12px;
	color: var(--second-color);
	font-size: 0.9rem;
}
h1 {
	font-size: 1.8rem;
	line-height: 1.2;
	color: var(--first-color);
	text-align: left;
}
h2 {
	margin: 0 0 12px;
	font-size: 1.15rem;
	color: var(--first-color);
	text-align: left;
}
.intro {
	color: var(--second-color);
}
.section {
	margin: 16px 0;
	padding: 18px;
	border-radius: 12px;
	border: 1px solid var(--third-color, #dbe2ef);
	background: #fff;
}
.share-btn {
	display: flex;
	width: fit-content;
	margin: 16px auto 0;
}
.more-btn {
	margin: 0;
}
.uni-link {
	display: inline;
	margin: 0;
	padding: 0;
	color: var(--second-color);
}
.muted {
	color: #6b7280;
}
.small {
	font-size: 0.85rem;
}
.course-list,
.rank-list {
	list-style: none;
	margin: 0 0 12px;
	padding: 0;
}
.course-list li {
	padding: 8px 0;
	border-bottom: 1px solid var(--third-color, #dbe2ef);
}
.course-home {
	display: flex;
	flex-wrap: wrap;
	justify-content: space-between;
	gap: 4px 12px;
}
.course-taken {
	font-size: 0.95rem;
	overflow-wrap: anywhere;
}
.rank-list a {
	margin: 0;
	padding: 0;
}
.rank-list li {
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	gap: 12px;
	padding: 6px 0;
}
.value {
	font-weight: 600;
	font-variant-numeric: tabular-nums;
}
@media (max-width: 600px) {
	.destination-page {
		padding: 4px 8px 24px;
	}
	h1 {
		font-size: 1.4rem;
	}
	.section {
		padding: 14px;
	}
}
</style>
