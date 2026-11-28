<template>
	<div>
		<h1 class="page-title">{{ $t("experiences.pageHeader") }}</h1>
		<p class="page-summary">{{ $t("experiences.info") }}</p>

		<br />

		<!-- Search Summary -->
		<div class="search-summary">
			{{ $t("experiences.searchInfo", { n: filteredExperiences.length, word: experienceWord }) }}
		</div>

		<!-- Search Field with Chips -->
		<div class="search-wrap">
			<div class="search-chip-container" :class="{ focused: searchFocused }" @click="$refs.searchInput?.focus()">
				<v-icon class="search-icon">mdi-magnify</v-icon>
				<v-chip v-for="(chip, index) in searchChips" :key="'chip-' + index" closable color="primary"
					variant="tonal" size="small" @click:close="removeChip(index)">{{ chip }}</v-chip>
				<div class="search-input-wrap">
					<input ref="searchInput" v-model="searchInput"
						:placeholder="searchChips.length === 0 ? $t('exchanges.search') : ''"
						:aria-label="$t('exchanges.search')"
						class="chip-search-input"
						@keydown.enter.prevent="onSearchEnter"
						@keydown.down.prevent="onArrowDown"
						@keydown.up.prevent="onArrowUp"
						@keydown.delete="onBackspace"
						@focus="searchFocused = true"
						@blur="onSearchBlur" />
					<div v-if="showSuggestions && filteredSuggestions.length > 0" class="suggestions-dropdown">
						<div v-for="(suggestion, i) in filteredSuggestions" :key="i" class="suggestion-item"
							:class="{ highlighted: i === highlightedIndex }"
							@mousedown.prevent="selectSuggestion(suggestion)">
							<v-icon size="small" class="suggestion-icon">{{ suggestion.icon }}</v-icon>
							<span class="suggestion-text">{{ suggestion.label }}</span>
							<span class="suggestion-type">{{ suggestion.type }}</span>
						</div>
					</div>
				</div>
			</div>
		</div>

		<br />

		<!-- Sort -->
		<div class="d-flex justify-end mb-4">
			<v-select v-model="sortBy" :items="sortOptions" item-title="label" item-value="value"
				:label="$t('experiences.sortBy')" density="compact" variant="outlined" hide-details style="max-width: 200px" />
		</div>

		<!-- Loading -->
		<div v-if="loading" class="d-flex justify-center py-8">
			<v-progress-circular indeterminate color="primary" />
		</div>

		<!-- Empty state -->
		<div v-else-if="filteredExperiences.length === 0" class="text-center py-8">
			<v-icon size="64" color="grey">mdi-file-document-outline</v-icon>
			<p class="search-summary mt-2">
				{{ searchChips.length > 0
					? $t("experiences.noExperiencesForFilter")
					: $t("experiences.noExperiences") }}
			</p>
		</div>

		<!-- Few experiences yet: ask people to write one -->
		<div v-if="!loading && searchChips.length === 0 && experienceCount < 5" class="share-prompt">
			<v-icon size="28" class="share-prompt-icon">mdi-file-document-outline</v-icon>
			<div class="share-prompt-text">
				<h2 class="share-prompt-title">{{ $t("experiences.sharePromptTitle") }}</h2>
				<p>{{ $t("experiences.sharePromptText") }}</p>
			</div>
			<v-btn class="btn btn-primary" :to="{ path: '/profil', query: { newExperience: '1' } }">{{ $t("experiences.writeExperience") }}</v-btn>
		</div>

		<!-- Experience Cards -->
		<div v-if="!loading && filteredExperiences.length" class="experiences-grid">
			<v-card v-for="experience in paginatedExperiences" :key="experience.id" class="experience-card"
				variant="outlined" rounded="lg" @click="goToExperience(experience.id)">
				<v-card-text>
					<div class="d-flex align-center justify-space-between ga-2 mb-2">
						<div class="d-flex align-center ga-2">
							<img v-if="experience.country" :src="getFlagUrl(experience.country)" alt="" width="24" height="18"
								class="flag-img" />
							<span class="text-caption text-medium-emphasis">
								{{ experience.university || '—' }}
							</span>
						</div>
						<v-chip v-if="experience.studyYear" size="x-small" variant="tonal" color="primary">
							{{ experience.studyYear }} {{ $t('database.studyYear') }}
						</v-chip>
					</div>

					<h3 class="experience-title">{{ experience.title }}</h3>

					<p class="experience-excerpt">{{ getExcerpt(experience.content) }}</p>

					<div class="d-flex align-center justify-space-between mt-2">
						<div class="d-flex align-center ga-2" role="img"
							:aria-label="$t('experiences.ratingAria', { n: experience.ratings?.overall || 0 })">
							<v-rating :model-value="experience.ratings?.overall || 0" color="amber" readonly
								density="compact" size="16" aria-hidden="true" />
							<span class="text-caption text-medium-emphasis" aria-hidden="true">
								{{ experience.ratings?.overall || 0 }}/5
							</span>
						</div>
						<div v-if="experience.helpfulCount" class="d-flex align-center ga-1">
							<v-icon size="14" color="grey-darken-1">mdi-thumb-up-outline</v-icon>
							<span class="text-caption text-medium-emphasis">{{ experience.helpfulCount }}</span>
						</div>
					</div>

					<div class="d-flex align-center justify-space-between mt-3">
						<span class="text-caption text-medium-emphasis">
							{{ $t("experiences.writtenBy") }} {{ experience.anonymous ? $t("experiences.anonymousLabel") : (experience.authorName || '—') }}
						</span>
						<span class="text-caption text-medium-emphasis">
							{{ formatDate(experience.createdAt) }}
						</span>
					</div>
				</v-card-text>
			</v-card>
		</div>

		<!-- Pagination -->
		<div v-if="totalPages > 1" class="d-flex justify-center mt-6">
			<v-pagination v-model="page" :length="totalPages" rounded="circle" />
		</div>

		<!-- FAB for creating an experience -->
		<v-btn v-if="isAuthenticated" class="fab-btn" icon size="large" color="primary"
			to="/profil?newExperience=true">
			<v-icon>mdi-plus</v-icon>
		</v-btn>

		<!-- Experience Detail Modal -->
		<ExperienceDetail v-if="selectedExperience" :experience="selectedExperience" @close="closeExperience"
			@voted="onVoted" />

	</div>
</template>

<script>
import { mapGetters } from "vuex";
import { getExperiencesData } from "../../js/experiencesCache";
import universitiesData from "../../data/universities.json";
import countriesInformation from "../../data/countriesInformation.json";
import placeholderFlag from "../../assets/images/placeholder_flag.png";
import ExperienceDetail from "./ExperienceDetail.vue";
import { toast } from "vue3-toastify";
import { fuzzyMatch } from "../../js/fuzzyMatch.js";

const ITEMS_PER_PAGE = 12;

export default {
	components: { ExperienceDetail },

	data() {
		return {
			loading: true,
			experiences: {},
			searchChips: [],
			searchInput: "",
			searchFocused: false,
			highlightedIndex: -1,
			sortBy: "newest",
			page: 1,
			universities: universitiesData.universities || {},
			countriesInfo: countriesInformation,
			resolvedExperienceId: null,
		};
	},

	computed: {
		experienceCount() {
			return Object.keys(this.experiences || {}).length;
		},
		...mapGetters(["user", "isAuthenticated"]),

		locale() {
			return this.$i18n.locale;
		},

		sortOptions() {
			return [
				{ label: this.$t("experiences.newest"), value: "newest" },
				{ label: this.$t("experiences.oldest"), value: "oldest" },
				{ label: this.$t("experiences.highestRated"), value: "highestRated" },
				{ label: this.$t("experiences.mostHelpful"), value: "mostHelpful" },
			];
		},

		experienceList() {
			return Object.entries(this.experiences).map(([id, experience]) => ({ id, ...experience }));
		},

		allSuggestions() {
			const suggestions = [];
			const added = new Set();

			for (const experience of this.experienceList) {
				if (experience.country && !added.has(experience.country)) {
					added.add(experience.country);
					const translated = this.$t(`countries.${experience.country}`);
					suggestions.push({ label: translated, type: this.$t("database.country"), icon: "mdi-earth" });
				}
			}

			const universityNames = new Set();
			for (const experience of this.experienceList) {
				if (experience.university) {
					const shortName = experience.university.split('(')[0].trim();
					if (!universityNames.has(shortName)) {
						universityNames.add(shortName);
						suggestions.push({ label: shortName, type: this.$t("database.university"), icon: "mdi-school" });
					}
				}
			}

			const studies = new Set();
			for (const experience of this.experienceList) {
				if (experience.study && !studies.has(experience.study)) {
					studies.add(experience.study);
					suggestions.push({ label: experience.study, type: this.$t("database.study"), icon: "mdi-book-open-variant" });
				}
			}

			return suggestions;
		},

		filteredSuggestions() {
			const input = this.searchInput.trim().toLowerCase();
			if (!input) return [];
			return this.allSuggestions
				.filter(s => s.label.toLowerCase().includes(input) && !this.searchChips.includes(s.label))
				.slice(0, 8);
		},

		showSuggestions() {
			return this.searchFocused && this.searchInput.trim().length > 0;
		},

		filteredExperiences() {
			let list = this.experienceList;

			if (this.searchChips.length > 0) {
				list = list.filter(experience => {
					return this.searchChips.every(chip => {
						const chipLower = chip.toLowerCase();
						const fields = [
							experience.title,
							experience.content,
							experience.university,
							experience.country,
							this.$t(`countries.${experience.country}`),
							experience.study,
							experience.authorName,
							experience.year != null ? String(experience.year) : "",
						];
						return fields.some(f => fuzzyMatch((f || "").toLowerCase(), chipLower));
					});
				});
			}

			if (this.sortBy === "newest") {
				list = [...list].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
			} else if (this.sortBy === "oldest") {
				list = [...list].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
			} else if (this.sortBy === "highestRated") {
				list = [...list].sort((a, b) => (b.ratings?.overall || 0) - (a.ratings?.overall || 0));
			} else if (this.sortBy === "mostHelpful") {
				list = [...list].sort((a, b) => (b.helpfulCount || 0) - (a.helpfulCount || 0));
			}

			return list;
		},

		experienceWord() {
			return this.filteredExperiences.length === 1
				? this.$t("experiences.experience_one")
				: this.$t("experiences.experience_other");
		},

		totalPages() {
			return Math.ceil(this.filteredExperiences.length / ITEMS_PER_PAGE);
		},

		paginatedExperiences() {
			const start = (this.page - 1) * ITEMS_PER_PAGE;
			return this.filteredExperiences.slice(start, start + ITEMS_PER_PAGE);
		},

		selectedExperience() {
			if (!this.resolvedExperienceId) return null;
			const experience = this.experiences[this.resolvedExperienceId];
			if (!experience) return null;
			return { id: this.resolvedExperienceId, ...experience };
		},
	},

	watch: {
		searchInput() { this.highlightedIndex = -1; },
		searchChips() { this.page = 1; },
		sortBy() { this.page = 1; },
		"$route.params.id": {
			immediate: true,
			handler(id) {
				this.resolvedExperienceId = id || null;
				if (!this.loading && id && !this.experiences[id]) {
					console.warn(`Experience not found: id "${id}" not present in loaded experiences`);
					this.showNotFoundAndRedirect();
				}
			},
		},
		selectedExperience(experience) {
			if (experience) {
				document.title = experience.title || this.$t("seo.pageTitles.ExperienceDetail");
			} else {
				document.title = this.$t("seo.pageTitles.Experiences");
			}
		},
	},

	async mounted() {
		try {
			this.experiences = await getExperiencesData();
		} catch (error) {
			console.error("Error loading experiences:", error);
		} finally {
			this.loading = false;
		}
	},

	methods: {
		getExcerpt(content, maxLength = 150) {
			if (!content) return "";
			if (content.length <= maxLength) return content;
			return content.substring(0, maxLength).trimEnd() + "…";
		},

		formatDate(timestamp) {
			if (!timestamp) return "";
			const localeCode = this.locale === "no" ? "nb-NO" : "en-GB";
			return new Date(timestamp).toLocaleDateString(localeCode, {
				day: "2-digit",
				month: "2-digit",
				year: "numeric",
			});
		},

		getFlagUrl(country) {
			const flagBaseUrl = "https://flagcdn.com/128x96/";
			const countryCode = this.getCountryCode(country).toLowerCase();
			if (countryCode === "unknown") return placeholderFlag;
			return `${flagBaseUrl}${countryCode}.png`;
		},

		getCountryCode(country) {
			const translated = this.$t(`countries.${country}`);
			if (this.locale === "en") {
				return this.countriesInfo.countryCodes.en[translated] || this.countriesInfo.countryCodes.en[country] || "unknown";
			}
			return this.countriesInfo.countryCodes.no[translated] || this.countriesInfo.countryCodes.no[country] || "unknown";
		},

		goToExperience(experienceId) {
			this.$router.push({ name: "ExperienceDetail", params: { id: experienceId } });
		},

		closeExperience() {
			this.$router.push({ name: "Experiences" });
		},

		onVoted({ experienceId, voted }) {
			const experience = this.experiences[experienceId];
			if (!experience || !this.user) return;

			const helpfulVotes = { ...(experience.helpfulVotes || {}) };
			if (voted) {
				helpfulVotes[this.user.uid] = true;
			} else {
				delete helpfulVotes[this.user.uid];
			}

			this.experiences = {
				...this.experiences,
				[experienceId]: {
					...experience,
					helpfulVotes,
					helpfulCount: (experience.helpfulCount || 0) + (voted ? 1 : -1),
				},
			};
		},

		showNotFoundAndRedirect() {
			this.$router.replace({ name: "Experiences" });
			setTimeout(() => {
				toast.error(this.$t("experiences.experienceNotFound"));
			}, 100);
		},

		removeChip(index) {
			this.searchChips.splice(index, 1);
		},

		onSearchEnter() {
			if (this.highlightedIndex >= 0 && this.filteredSuggestions[this.highlightedIndex]) {
				this.selectSuggestion(this.filteredSuggestions[this.highlightedIndex]);
				return;
			}
			const input = this.searchInput.trim();
			if (input && !this.searchChips.includes(input)) {
				this.searchChips.push(input);
				this.searchInput = "";
				this.highlightedIndex = -1;
			}
		},

		selectSuggestion(suggestion) {
			if (!this.searchChips.includes(suggestion.label)) {
				this.searchChips.push(suggestion.label);
			}
			this.searchInput = "";
			this.highlightedIndex = -1;
			this.$nextTick(() => {
				this.$refs.searchInput?.focus();
			});
		},

		onArrowDown() {
			if (this.filteredSuggestions.length > 0) {
				this.highlightedIndex = Math.min(this.highlightedIndex + 1, this.filteredSuggestions.length - 1);
			}
		},

		onArrowUp() {
			if (this.highlightedIndex > 0) {
				this.highlightedIndex--;
			}
		},

		onBackspace() {
			if (this.searchInput === "" && this.searchChips.length > 0) {
				this.searchChips.pop();
			}
		},

		onSearchBlur() {
			setTimeout(() => {
				this.searchFocused = false;
			}, 150);
		},
	},
};
</script>

<style scoped>
.search-summary {
	font-size: 14px;
	color: #6b7280;
	margin-bottom: 8px;
}

.search-wrap {
	margin: 10px auto 18px;
}

.search-chip-container {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 6px;
	padding: 8px 16px;
	border-radius: 999px;
	background: rgba(255, 255, 255, 0.85);
	box-shadow: 0 6px 18px rgba(0, 0, 0, 0.08);
	transition: box-shadow 180ms ease, background 180ms ease;
	cursor: text;
	min-height: 48px;
}

.search-chip-container:hover {
	box-shadow: 0 10px 24px rgba(0, 0, 0, 0.12);
	background: rgba(255, 255, 255, 0.92);
}

.search-chip-container.focused {
	box-shadow: 0 0 0 4px rgba(25, 118, 210, 0.18), 0 10px 24px rgba(0, 0, 0, 0.12);
}

.search-icon {
	color: #9ca3af;
	flex-shrink: 0;
}

.search-input-wrap {
	flex: 1;
	min-width: 120px;
	position: relative;
}

.chip-search-input {
	width: 100%;
	border: none;
	outline: none;
	background: transparent;
	font-size: 16px;
	padding: 4px 0;
	color: var(--first-color, #112d4e);
}

.chip-search-input::placeholder {
	color: #9ca3af;
}

.suggestions-dropdown {
	position: absolute;
	top: calc(100% + 12px);
	left: -16px;
	right: -16px;
	min-width: 300px;
	background: white;
	border-radius: 12px;
	box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14);
	border: 1px solid var(--third-color, #dbe2ef);
	overflow: hidden;
	z-index: 1000;
}

.suggestion-item {
	display: flex;
	align-items: center;
	gap: 10px;
	padding: 10px 14px;
	cursor: pointer;
	transition: background-color 0.1s;
	font-size: 14px;
}

.suggestion-item:hover,
.suggestion-item.highlighted {
	background-color: var(--fourth-color, #f9f7f7);
}

.suggestion-icon {
	color: var(--second-color, #3f72af);
	opacity: 0.7;
}

.suggestion-text {
	flex: 1;
	color: var(--first-color, #112d4e);
}

.suggestion-type {
	font-size: 12px;
	color: #9ca3af;
	text-transform: uppercase;
	letter-spacing: 0.5px;
}

.experiences-grid {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
	gap: 16px;
}

.experience-card {
	cursor: pointer;
	border-color: var(--third-color, #dbe2ef) !important;
	transition: box-shadow 0.15s ease, transform 0.1s ease;
}

.experience-card:hover {
	box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
	transform: translateY(-2px);
}

.experience-title {
	font-size: 1.05rem;
	font-weight: 700;
	line-height: 1.3;
	margin-bottom: 6px;
}

.experience-excerpt {
	font-size: 0.9rem;
	line-height: 1.5;
	color: rgba(0, 0, 0, 0.65);
	margin: 0;
}

.flag-img {
	border-radius: 2px;
	object-fit: cover;
}

.fab-btn {
	position: fixed;
	bottom: 24px;
	right: 24px;
	z-index: 100;
}

@media (max-width: 600px) {
	.experiences-grid {
		grid-template-columns: 1fr;
	}

	.fab-btn {
		bottom: 80px;
		right: 16px;
	}
}

.share-prompt {
	display: flex;
	align-items: center;
	gap: 16px;
	margin: 0 0 20px;
	padding: 16px 20px;
	border-radius: 12px;
	background: rgba(var(--third-color-rgb), 0.6);
}

.share-prompt-icon {
	color: rgb(var(--v-theme-primary));
	flex-shrink: 0;
}

.share-prompt-text {
	flex: 1;
}

.share-prompt-title {
	margin: 0 0 2px;
	font-size: 1.05rem;
}

.share-prompt-text p {
	margin: 0;
	color: var(--second-color);
	font-size: 0.9rem;
}

@media (max-width: 600px) {
	.share-prompt {
		flex-direction: column;
		align-items: stretch;
	}

	.share-prompt-icon {
		display: none;
	}
}
</style>
