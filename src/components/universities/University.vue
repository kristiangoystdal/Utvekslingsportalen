<!--
	One destination university: what students have shared in the portal, and
	DBH (HK-dir) exchange numbers. The two are shown in separate sections and
	the DBH numbers are never added to the portal's own counts.
-->
<template>
	<div class="university-page">
		<router-link class="back-link" :to="{ name: 'Exchanges' }">
			<v-icon size="small">mdi-arrow-left</v-icon>
			{{ $t("university.backToExchanges") }}
		</router-link>

		<div v-if="!info" class="section">
			<p>{{ $t("university.notFound") }}</p>
		</div>

		<template v-else>
			<!-- Header -->
			<header class="uni-header">
				<div class="uni-place">
					<img v-if="flagUrl" :src="flagUrl" alt="" width="24" height="18" class="flag" />
					<span>
						<router-link v-if="countrySlug" class="country-link" :to="{ name: 'Country', params: { slug: countrySlug } }">{{ countryName }}</router-link>
						<template v-else>{{ countryName }}</template>
						<template v-if="city"> · {{ city }}</template>
					</span>
				</div>
				<h1 class="uni-title">{{ info.original_name }}</h1>
				<p v-if="subtitle" class="uni-subtitle">{{ subtitle }}</p>
				<v-btn class="share-btn" variant="tonal" color="primary" prepend-icon="mdi-share-variant-outline"
					@click="share">
					{{ copied ? $t("university.linkCopied") : $t("university.share") }}
				</v-btn>
			</header>

			<!-- Portal data (user-submitted) + call to action -->
			<section class="section portal-grid">
				<div>
					<h3 class="section-title">{{ $t("university.portalHeading") }}</h3>
					<ul class="stats">
						<li class="stat">
							<span class="stat-value">{{ portalStats ? fmt(portalStats.exchanges) : "–" }}</span>
							<span class="stat-label">{{ $t("university.portalExchanges") }}</span>
						</li>
						<li class="stat">
							<span class="stat-value">{{ portalStats ? fmt(portalStats.courses) : "–" }}</span>
							<span class="stat-label">{{ $t("university.portalCourses") }}</span>
						</li>
					</ul>
					<p v-for="r in rents" :key="r.currency" class="rent-line">
						<v-icon size="16" aria-hidden="true">mdi-home-outline</v-icon>
						{{ $t("university.rentMedian", { amount: r.median.toLocaleString(locale), currency: r.currency }) }}
						<span class="muted small">{{ $t("university.rentBasedOn", { n: r.count }) }}</span>
					</p>
					<p v-if="portalStats && portalStats.exchanges === 0" class="muted">
						{{ $t("university.noPortalData") }}
					</p>
					<v-btn v-else-if="portalStats" class="uni-btn" color="primary"
						:to="{ name: 'Exchanges', query: { search: university } }">
						{{ $t("university.seeCourses") }}
					</v-btn>
				</div>

				<div class="cta">
					<h3 class="cta-title">{{ $t("university.ctaTitle") }}</h3>
					<p class="cta-text">{{ $t("university.ctaText", { university: info.original_name }) }}</p>
					<v-btn class="uni-btn" color="primary" :to="{ path: '/profil', query: { tab: 'exchange' } }">
						{{ $t("university.ctaButton") }}
					</v-btn>
					<router-link class="before-link" :to="{ name: 'BeforeYouGo' }">
						{{ $t("university.beforeYouGo") }}
						<v-icon size="small">mdi-arrow-right</v-icon>
					</router-link>
				</div>
			</section>

			<!-- DBH numbers -->
			<section class="section">
				<h3 class="section-title">
					{{ $t("university.dbhHeading", { from: yearRange[0], to: yearRange[1] }) }}
				</h3>

				<p v-if="dbhLoading" class="muted">…</p>
				<p v-else-if="dbhError" class="muted">{{ $t("university.dbhError") }}</p>
				<p v-else-if="!dbh" class="muted">{{ $t("university.noDbhData") }}</p>

				<template v-else>
					<div class="dbh-grid">
						<div>
							<div class="dbh-total">
								<span class="dbh-total-value">{{ formatDbhValue(dbh.total, true) }}</span>
								<span class="dbh-total-label">{{ $t("university.dbhMeasure") }}</span>
							</div>
							<h4 class="sub-title">{{ $t("university.perYear") }}</h4>
							<YearChart :years="dbh.years" :label="$t('university.perYear')" />
						</div>

						<div v-if="breakdown.visible.length || breakdown.hidden">
							<h4 class="sub-title first">{{ $t("university.byInstitution") }}</h4>
							<ol class="inst-list">
								<li v-for="inst in breakdown.visible.slice(0, 8)" :key="inst.key" class="inst-row">
									<span class="inst-name" :title="inst.name">{{ institutionLabel(inst) }}</span>
									<span class="inst-track">
										<span class="inst-bar" :style="{ width: instWidth(inst.value) }"></span>
									</span>
									<span class="inst-value">{{ formatDbhValue(inst) }}</span>
								</li>
							</ol>
							<p v-if="otherInstitutions" class="muted small">
								{{ $t(breakdown.visible.length ? "university.othersTooFew" : "university.allTooFew", { n: otherInstitutions }) }}
							</p>
						</div>
					</div>

					<router-link class="stats-link" :to="{ name: 'Statistics' }">
						{{ $t("university.seeAllStatistics") }}
						<v-icon size="small">mdi-arrow-right</v-icon>
					</router-link>

					<DbhSource :source="dbhData.stats.source" :fetched-at="dbhData.stats.fetchedAt" />
				</template>
			</section>
		</template>
	</div>
</template>

<script>
import universitiesData from "../../data/universities.json";
import countriesInformation from "../../data/countriesInformation.json";
import homeUniversities from "../../data/homeUniversities.json";
import DbhSource from "../common/DbhSource.vue";
import YearChart from "../common/YearChart.vue";
import dbhFormat from "../../mixins/dbhFormat";
import { loadDbhData, universityStats, institutionBreakdown } from "../../js/dbhStats";
import { getExchangesData } from "../../js/exchangesCache";
import { getCoursesData } from "../../js/coursesCache";
import { countPortalExchanges } from "../../js/portalUniversityStats";
import { getExperiencesData } from "../../js/experiencesCache";
import { COUNTRIES } from "../../js/destinations";
import { rentSummary } from "../../js/housing";
import { track } from "../../js/analytics.js";

const EXTRA_COUNTRY_CODES = { "Costa Rica": "CR", Palestine: "PS" };

export default {
	name: "University",
	components: { DbhSource, YearChart },
	mixins: [dbhFormat],
	data() {
		return {
			portalStats: null,
			rents: [],
			dbhData: null,
			dbhLoading: true,
			dbhError: false,
			copied: false,
		};
	},
	computed: {
		country() {
			return this.$route.params.country;
		},
		university() {
			return this.$route.params.university;
		},
		info() {
			return universitiesData.universities[this.country]?.[this.university] || null;
		},
		locale() {
			return this.$i18n.locale === "en" ? "en-GB" : "nb-NO";
		},
		countrySlug() {
			return COUNTRIES.find((c) => c.key === this.country)?.slug || null;
		},
		countryName() {
			const key = `countries.${this.country}`;
			const name = this.$t(key);
			return name === key ? this.country : name;
		},
		city() {
			if (!this.info) return "";
			return this.$i18n.locale === "en" ? this.info.english_city : this.info.original_city;
		},
		subtitle() {
			if (!this.info) return "";
			const parts = [];
			if (this.info.english_name && this.info.english_name !== this.info.original_name) {
				parts.push(this.info.english_name);
			}
			const abbr = (this.info.abbreviation || "").trim();
			const same = (a, b) => a.toLocaleLowerCase("nb") === (b || "").toLocaleLowerCase("nb");
			// Some entries store the full name as the abbreviation; skip those.
			if (abbr && !same(abbr, this.info.original_name) && !same(abbr, this.info.english_name)) {
				parts.push(abbr);
			}
			return parts.join(" · ");
		},
		flagUrl() {
			const code = countriesInformation.countryCodes.en[this.country] || EXTRA_COUNTRY_CODES[this.country];
			return code ? `https://flagcdn.com/w40/${code.toLowerCase()}.png` : "";
		},
		yearRange() {
			const years = this.dbhData?.stats.years || [2021, 2025];
			return [years[0], years[years.length - 1]];
		},
		dbh() {
			if (!this.dbhData || !this.info) return null;
			return universityStats(this.dbhData, this.country, this.university);
		},
		breakdown() {
			if (!this.dbh) return { visible: [], hidden: 0 };
			return institutionBreakdown(this.dbhData, this.dbh.keys);
		},
		otherInstitutions() {
			return Math.max(0, this.breakdown.visible.length - 8) + this.breakdown.hidden;
		},
		maxInst() {
			return Math.max(1, ...this.breakdown.visible.map((i) => i.value));
		},
	},
	watch: {
		"$route.params": {
			handler() {
				this.load();
			},
		},
		"$i18n.locale"() {
			this.setTitle();
		},
	},
	mounted() {
		this.load();
	},
	methods: {
		fmt(n) {
			return n.toLocaleString(this.locale);
		},
		instWidth(value) {
			return `${Math.max(2, (value / this.maxInst) * 100)}%`;
		},
		institutionLabel(inst) {
			return inst.inPortal && homeUniversities[inst.key] ? inst.key : inst.name;
		},
		setTitle() {
			if (!this.info) return;
			const params = { name: this.info.original_name };
			document.title = this.$t("seo.university.title", params);
			document.querySelector("meta[name='description']")?.setAttribute("content", this.$t("seo.university.description", params));
		},
		async share() {
			const url = window.location.href;
			try {
				if (navigator.share) {
					await navigator.share({ title: document.title, url });
				} else {
					await navigator.clipboard.writeText(url);
					this.copied = true;
					setTimeout(() => { this.copied = false; }, 2000);
				}
				track("share", { content_type: "university", item_id: this.university });
			} catch (error) {
				// AbortError means the user closed the share sheet.
				if (error.name !== "AbortError") console.error("Could not share:", error);
			}
		},
		async load() {
			this.setTitle();
			if (!this.info) return;
			track("open_university", { country: this.country, university: this.university });

			this.dbhLoading = true;
			this.dbhError = false;
			loadDbhData()
				.then((data) => {
					this.dbhData = data;
				})
				.catch((error) => {
					console.error("Could not load DBH stats:", error);
					this.dbhError = true;
				})
				.finally(() => {
					this.dbhLoading = false;
				});

			try {
				// Experiences are only needed for the rent summary; don't fail the page on them.
				getExperiencesData()
					.then((experiences) => { this.rents = rentSummary(experiences, this.country, this.university); })
					.catch((error) => console.error("Could not load experiences:", error));
				const [exchanges, courses] = await Promise.all([getExchangesData(), getCoursesData()]);
				this.portalStats = countPortalExchanges(exchanges, courses, this.country, this.university);
			} catch (error) {
				console.error("Could not load exchanges:", error);
			}
		},
	},
};
</script>

<style scoped>
.country-link {
	margin: 0;
	padding: 0;
	color: var(--second-color);
	text-decoration: underline;
}

.university-page {
	max-width: 900px;
	margin: 0 auto;
	padding: 8px 16px 32px;
	text-align: left;
}

.back-link {
	display: inline-flex;
	align-items: center;
	gap: 4px;
	margin: 8px 0 16px;
	color: var(--second-color);
	text-decoration: none;
	font-size: 0.9rem;
}

.back-link:hover {
	text-decoration: underline;
}

.uni-header {
	margin-bottom: 20px;
}

.uni-place {
	display: flex;
	align-items: center;
	gap: 8px;
	color: #6b7280;
	font-size: 0.95rem;
}

.flag {
	border-radius: 2px;
	object-fit: cover;
}

.uni-title {
	margin: 6px 0 2px;
	font-size: 1.8rem;
	line-height: 1.2;
	color: var(--first-color);
	text-align: left;
}

/* The global .v-btn padding pushes the label off centre, so reset top/bottom. */
.uni-btn {
	padding-block: 0 !important;
}

.share-btn {
	margin: 10px 0 0;
	padding-block: 0 !important;
}

.uni-subtitle {
	margin: 0;
	color: var(--second-color);
}

.section {
	margin: 16px 0;
	padding: 18px;
	border-radius: 12px;
	border: 1px solid var(--third-color, #dbe2ef);
	background: #fff;
}

.section-title {
	margin: 0 0 12px;
	font-size: 1.15rem;
	color: var(--first-color);
}

.sub-title {
	margin: 20px 0 8px;
	font-size: 0.95rem;
	color: var(--first-color);
}

.muted {
	color: #6b7280;
	margin: 8px 0;
}

.small {
	font-size: 0.85rem;
}

/* Same look as the key numbers on the homepage */
.stats {
	list-style: none;
	display: grid;
	grid-template-columns: repeat(2, 1fr);
	gap: 12px;
	margin: 0 0 12px;
	padding: 0;
}

.rent-line {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 6px;
	margin: 0 0 12px;
	color: var(--first-color);
	font-weight: 500;
}

.portal-grid {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 20px;
	align-items: stretch;
}

.dbh-grid {
	display: grid;
	grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
	gap: 28px;
	align-items: start;
}

.sub-title.first {
	margin-top: 0;
}

.stats-link {
	display: inline-flex;
	align-items: center;
	gap: 4px;
	margin-top: 16px;
	color: var(--second-color);
	font-size: 0.9rem;
	text-decoration: none;
}

.stats-link:hover {
	text-decoration: underline;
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

.cta {
	display: flex;
	flex-direction: column;
	align-items: flex-start;
	justify-content: center;
	gap: 8px;
	padding: 18px;
	border-radius: 12px;
	background: rgba(var(--third-color-rgb), 0.6);
}

.cta-title {
	margin: 0 0 4px;
	font-size: 1.1rem;
	color: var(--first-color);
}

.before-link {
	display: inline-flex;
	align-items: center;
	gap: 4px;
	margin-top: 4px;
	color: var(--second-color);
	font-size: 0.9rem;
}

.before-link:hover {
	text-decoration: underline;
}

.cta-text {
	margin: 0 0 4px;
	color: var(--second-color);
}

.dbh-total {
	display: flex;
	align-items: baseline;
	flex-wrap: wrap;
	gap: 8px;
}

.dbh-total-value {
	font-size: 2rem;
	font-weight: 700;
	color: var(--first-color);
	font-variant-numeric: tabular-nums;
}

.dbh-total-label {
	color: var(--second-color);
}

/* Institution bars */
.inst-list {
	list-style: none;
	margin: 0;
	padding: 0;
}

.inst-row {
	display: grid;
	grid-template-columns: minmax(4rem, 9rem) 1fr 3rem;
	align-items: center;
	gap: 10px;
	padding: 4px 0;
}

.inst-name {
	font-size: 0.9rem;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.inst-track {
	height: 0.75rem;
	border-radius: 999px;
	background: rgba(var(--v-theme-primary), 0.1);
	overflow: hidden;
}

.inst-bar {
	display: block;
	height: 100%;
	border-radius: 999px;
	background: rgb(var(--v-theme-primary));
}

.inst-value {
	text-align: right;
	font-weight: 600;
	font-variant-numeric: tabular-nums;
}

@media (max-width: 800px) {
	.portal-grid,
	.dbh-grid {
		grid-template-columns: 1fr;
	}

	.dbh-grid {
		gap: 8px;
	}

	.sub-title.first {
		margin-top: 20px;
	}
}

@media (max-width: 600px) {
	.university-page {
		padding: 4px 8px 24px;
	}

	.uni-title {
		font-size: 1.4rem;
	}

	.section,
	.cta {
		padding: 14px;
	}

	.cta {
		align-items: stretch;
	}

	.cta .uni-btn {
		width: 100%;
	}

	.stat-value {
		font-size: 1.4rem;
	}

	.inst-row {
		grid-template-columns: minmax(5rem, 8rem) 1fr 2.75rem;
	}
}
</style>
