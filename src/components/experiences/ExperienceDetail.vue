<template>
	<v-dialog :model-value="true" max-width="800" scrollable @update:model-value="close">
		<v-card rounded="xl" class="detail-card">
			<!-- Header -->
			<v-card-title class="d-flex align-center pa-4 pa-sm-5 pb-2">
				<div class="flex-grow-1 min-width-0">
					<div class="d-flex align-center ga-2 mb-1">
						<img v-if="experience.country" :src="getFlagUrl(experience.country)" alt="" width="28" height="21"
							class="flag-img" />
						<span class="text-body-2 text-medium-emphasis text-truncate">
							{{ experience.university || '—' }}
						</span>
					</div>
					<h2 class="detail-title">{{ experience.title }}</h2>
					<div class="detail-meta mt-1">
						<span class="text-caption text-medium-emphasis">
							{{ $t("experiences.writtenBy") }}
							{{ experience.anonymous ? $t("experiences.anonymousLabel") : (experience.authorName || '—') }}
						</span>
						<span class="text-caption text-medium-emphasis">·</span>
						<span class="text-caption text-medium-emphasis">{{ formatDate(experience.createdAt) }}</span>
						<template v-if="experience.study">
							<span class="text-caption text-medium-emphasis">·</span>
							<span class="text-caption text-medium-emphasis">{{ experience.study }}</span>
						</template>
						<template v-if="experience.semester || experience.year">
							<span class="text-caption text-medium-emphasis">·</span>
							<span class="text-caption text-medium-emphasis">
								{{ experience.semester }} {{ experience.year }}
							</span>
						</template>
					</div>
				</div>
				<v-btn icon variant="text" size="small" @click="close" class="ml-2 flex-shrink-0">
					<v-icon>mdi-close</v-icon>
				</v-btn>
			</v-card-title>

			<v-divider />

			<!-- Body -->
			<v-card-text class="pa-4 pa-sm-5 detail-body">
				<!-- Ratings -->
				<div class="ratings-section mb-5">
					<h3 class="section-label mb-2">{{ $t("experiences.ratings") }}</h3>
					<div class="ratings-grid">
						<div v-for="key in ratingKeys" :key="key" class="rating-row">
							<div class="rating-label">
								<v-icon size="18" class="rating-icon">{{ ratingIcons[key] }}</v-icon>
								<span class="text-body-2">{{ $t(`experiences.${key}`) }}</span>
							</div>
							<div class="star-row">
								<v-icon v-for="n in 5" :key="n" size="24"
									:color="n <= (experience.ratings?.[key] || 0) ? 'amber' : 'grey-lighten-1'">
									{{ n <= (experience.ratings?.[key] || 0) ? 'mdi-star' : 'mdi-star-outline' }}
								</v-icon>
							</div>
						</div>
					</div>
				</div>

				<!-- Content -->
				<div v-if="experience.content" class="mb-5">
					<article class="markdown-body" v-html="renderedContent" />
				</div>

				<!-- Pros / Cons -->
				<div v-if="(experience.pros && experience.pros.length > 0) || (experience.cons && experience.cons.length > 0)"
					class="pro-con-grid mb-4">
					<div v-if="experience.pros && experience.pros.length > 0">
						<h3 class="section-label mb-2">{{ $t("experiences.pros") }}</h3>
						<ul class="pro-con-list">
							<li v-for="(pro, i) in experience.pros" :key="'pro-' + i">
								<v-icon size="18" color="success" class="pro-con-icon">mdi-check-circle</v-icon>
								<span>{{ pro }}</span>
							</li>
						</ul>
					</div>

					<div v-if="experience.cons && experience.cons.length > 0">
						<h3 class="section-label mb-2">{{ $t("experiences.cons") }}</h3>
						<ul class="pro-con-list">
							<li v-for="(con, i) in experience.cons" :key="'con-' + i">
								<v-icon size="18" color="error" class="pro-con-icon">mdi-close-circle</v-icon>
								<span>{{ con }}</span>
							</li>
						</ul>
					</div>
				</div>

				<!-- Tips -->
				<div v-if="experience.tips" class="tips-box mb-4">
					<h3 class="section-label mb-2">
						<v-icon size="20" class="mr-1">mdi-lightbulb-outline</v-icon>
						{{ $t("experiences.tips") }}
					</h3>
					<p class="tips-text">{{ experience.tips }}</p>
				</div>

				<!-- Housing (optional) -->
				<div v-if="housingRows.length" class="housing-box mb-4">
					<h3 class="section-label mb-2">
						<v-icon size="20" class="mr-1">mdi-home-outline</v-icon>
						{{ $t("experiences.housingInfo.heading") }}
					</h3>
					<dl class="housing-facts">
						<div v-for="row in housingRows" :key="row.key" class="housing-fact">
							<dt>{{ row.label }}</dt>
							<dd>{{ row.value }}</dd>
						</div>
					</dl>
				</div>
			</v-card-text>

			<v-divider />

			<!-- Footer -->
			<v-card-actions class="pa-4 pa-sm-5 d-flex flex-wrap ga-3">
				<v-btn :variant="hasVoted ? 'flat' : 'tonal'" :color="hasVoted ? 'primary' : undefined"
					@click="handleVote">
					<v-icon start>{{ hasVoted ? 'mdi-thumb-up' : 'mdi-thumb-up-outline' }}</v-icon>
					{{ $t("experiences.wasThisHelpful") }}
					<span v-if="helpfulCount > 0" class="ml-1">({{ helpfulCount }})</span>
				</v-btn>
				<v-btn v-if="experience.exchangeId && !inline" variant="tonal" color="primary" :to="exchangeLink">
					<v-icon start>mdi-swap-horizontal</v-icon>
					{{ $t("experiences.viewExchange") }}
				</v-btn>
				<template v-if="isAuthor">
					<v-btn variant="tonal" color="secondary" @click="handleEdit">
						<v-icon start>mdi-pencil-outline</v-icon>
						{{ $t("experiences.edit") }}
					</v-btn>
					<v-btn variant="tonal" color="error" @click="deleteDialog = true">
						<v-icon start>mdi-trash-can-outline</v-icon>
						{{ $t("experiences.delete") }}
					</v-btn>
				</template>
				<v-spacer />
				<v-btn variant="text" @click="copyLink">
					<v-icon start>mdi-share-variant</v-icon>
					{{ copied ? $t("experiences.linkCopied") : $t("experiences.share") }}
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>

	<!-- Delete confirmation dialog -->
	<v-dialog v-model="deleteDialog" max-width="420">
		<v-card rounded="xl">
			<v-card-title class="pa-5 pb-2">{{ $t("experiences.confirmDelete") }}</v-card-title>
			<v-card-text class="pa-5 pt-1 text-medium-emphasis">
				{{ $t("experiences.confirmDeleteBody") }}
			</v-card-text>
			<v-card-actions class="pa-4 pt-0 ga-2">
				<v-spacer />
				<v-btn variant="text" @click="deleteDialog = false">{{ $t("experiences.cancel") }}</v-btn>
				<v-btn color="error" variant="tonal" :loading="deleting" @click="confirmDelete">
					{{ $t("experiences.delete") }}
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
import { housingFacts } from "../../js/housing";
import MarkdownIt from "markdown-it";
import DOMPurify from "dompurify";
import { mapGetters } from "vuex";
import countriesInformation from "../../data/countriesInformation.json";
import placeholderFlag from "../../assets/images/placeholder_flag.png";
import { deleteExperience, toggleHelpfulVote } from "../../js/experiencesCache";
import { toast } from "vue3-toastify";

const md = new MarkdownIt({
	html: false,
	linkify: true,
	typographer: true,
	breaks: true,
});

export default {
	name: "ExperienceDetail",

	props: {
		experience: { type: Object, required: true },
		// When true: edit button emits 'edit' instead of navigating to edit route
		inline: { type: Boolean, default: false },
	},

	emits: ["close", "edit", "voted"],

	data() {
		return {
			copied: false,
			deleteDialog: false,
			deleting: false,
			voting: false,
			countriesInfo: countriesInformation,
			ratingKeys: ["overall", "academic", "social", "housing", "costOfLiving"],
			ratingIcons: {
				overall: "mdi-star-outline",
				academic: "mdi-school-outline",
				social: "mdi-account-group-outline",
				housing: "mdi-home-outline",
				costOfLiving: "mdi-cash-multiple",
			},
		};
	},

	computed: {
		housingRows() {
			const locale = this.$i18n.locale === "en" ? "en-GB" : "nb-NO";
			return housingFacts(this.experience?.housing, this.$t, locale);
		},
		...mapGetters(["user"]),

		locale() {
			return this.$i18n.locale;
		},

		isAuthor() {
			return this.user && this.experience.authorId && this.user.uid === this.experience.authorId;
		},

		helpfulCount() {
			return this.experience.helpfulCount || 0;
		},

		hasVoted() {
			return !!(this.user && this.experience.helpfulVotes?.[this.user.uid]);
		},

		editLink() {
			if (!this.experience.id) return null;
			return { name: "EditExperience", params: { id: this.experience.id } };
		},

		renderedContent() {
			if (!this.experience.content) return "";
			return DOMPurify.sanitize(md.render(this.experience.content));
		},

		exchangeLink() {
			if (!this.experience.exchangeId) return null;
			const search = this.experience.university || "";
			return { path: "/utvekslinger", query: { search, r: this.experience.exchangeId } };
		},
	},

	methods: {
		close() {
			this.$emit("close");
		},

		handleEdit() {
			if (this.inline) {
				this.$emit("edit", this.experience);
			} else if (this.editLink) {
				this.$router.push(this.editLink);
			}
		},

		async handleVote() {
			if (!this.user) {
				toast.warning(this.$t("experiences.loginToVote"));
				return;
			}
			if (this.voting) return;
			this.voting = true;
			try {
				const voted = await toggleHelpfulVote(this.experience.id, this.user.uid);
				this.$emit("voted", { experienceId: this.experience.id, voted });
			} catch (error) {
				console.error("Error voting on experience:", error);
				toast.error(this.$t("notifications.experienceError"));
			} finally {
				this.voting = false;
			}
		},

		async confirmDelete() {
			this.deleting = true;
			try {
				await deleteExperience(this.experience.id);
				toast.success(this.$t("notifications.experienceDeleted"));
				this.deleteDialog = false;
				this.$emit("close");
			} catch (error) {
				console.error("Error deleting experience:", error);
				toast.error(this.$t("notifications.experienceError"));
			} finally {
				this.deleting = false;
			}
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

		async copyLink() {
			try {
				await navigator.clipboard.writeText(window.location.href);
				this.copied = true;
				setTimeout(() => { this.copied = false; }, 2000);
			} catch {
				// clipboard not available
			}
		},
	},
};
</script>

<style scoped>
.detail-card {
	overflow: hidden;
}

.min-width-0 {
	min-width: 0;
}

.detail-title {
	font-size: 1.3rem;
	font-weight: 700;
	line-height: 1.3;
	word-wrap: break-word;
	overflow-wrap: break-word;
}

.detail-meta {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 4px;
}

.flag-img {
	border-radius: 2px;
	object-fit: cover;
	flex-shrink: 0;
}

.section-label {
	font-size: 0.95rem;
	font-weight: 700;
}

/* Ratings */
.ratings-grid {
	display: grid;
	grid-template-columns: 1fr 1fr;
	column-gap: 32px;
	row-gap: 10px;
}

.rating-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	line-height: 1;
}

.rating-label {
	display: flex;
	align-items: center;
	gap: 8px;
	min-width: 0;
	white-space: nowrap;
	flex-shrink: 0;
	line-height: 1;
}

.rating-label span {
	line-height: 1;
}

.rating-icon {
	color: rgb(var(--v-theme-primary));
	flex-shrink: 0;
}

.star-row {
	display: flex;
	align-items: center;
	gap: 10px;
	line-height: 1;
}

.star-row :deep(.v-icon) {
	display: inline-flex;
	align-items: center;
}

/* Pros / Cons */
.pro-con-grid {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 0 24px;
}

.pro-con-list {
	list-style: none;
	padding: 0;
	margin: 0;
}

.pro-con-list li {
	display: flex;
	align-items: flex-start;
	padding: 4px 0;
	font-size: 0.95rem;
	line-height: 1.5;
}

.pro-con-icon {
	flex-shrink: 0;
	margin-right: 8px;
	margin-top: 2px;
}

/* Housing */
.housing-box {
	padding: 14px 16px;
	border-radius: 10px;
	border: 1px solid var(--third-color, #dbe2ef);
}

.housing-facts {
	display: grid;
	gap: 6px;
	margin: 0;
}

.housing-fact {
	display: grid;
	grid-template-columns: minmax(8rem, 12rem) 1fr;
	gap: 8px;
	font-size: 0.92rem;
}

.housing-fact dt {
	color: #6b7280;
}

.housing-fact dd {
	margin: 0;
	color: var(--first-color);
	font-weight: 500;
}

@media (max-width: 600px) {
	.housing-fact {
		grid-template-columns: 1fr;
		gap: 0;
	}
}

/* Tips */
.tips-box {
	background: rgba(var(--v-theme-primary), 0.06);
	border-left: 4px solid rgb(var(--v-theme-primary));
	border-radius: 8px;
	padding: 12px 16px;
}

.tips-text {
	margin: 0;
	font-size: 0.95rem;
	line-height: 1.6;
	word-wrap: break-word;
	overflow-wrap: break-word;
}

/* Markdown */
.markdown-body {
	color: rgba(0, 0, 0, 0.84);
	overflow-wrap: break-word;
	word-wrap: break-word;
}

.markdown-body :deep(h1) {
	display: none;
}

.markdown-body :deep(h2) {
	font-size: 1.15rem;
	font-weight: 700;
	margin: 1rem 0 0.4rem;
}

.markdown-body :deep(h3) {
	font-size: 1rem;
	font-weight: 700;
	margin: 0.8rem 0 0.3rem;
}

.markdown-body :deep(p) {
	margin: 0 0 0.65rem;
	font-size: 0.95rem;
	line-height: 1.65;
}

.markdown-body :deep(p:last-child) {
	margin-bottom: 0;
}

.markdown-body :deep(ul),
.markdown-body :deep(ol) {
	padding-left: 1.25rem;
	margin: 0.4rem 0 0.7rem;
}

.markdown-body :deep(li) {
	margin: 0.2rem 0;
	line-height: 1.6;
	font-size: 0.95rem;
}

.markdown-body :deep(a) {
	color: rgb(var(--v-theme-primary));
	font-weight: 600;
	text-decoration: none;
}

.markdown-body :deep(a:hover) {
	text-decoration: underline;
}

.markdown-body :deep(blockquote) {
	margin: 0.5rem 0 0.75rem;
	padding: 0.5rem 0.75rem;
	border-left: 3px solid rgba(var(--v-theme-primary), 0.5);
	background: rgba(0, 0, 0, 0.03);
	border-radius: 6px;
}

.detail-body {
	max-height: 70vh;
	overflow-x: hidden;
}

/* Mobile */
@media (max-width: 600px) {
	.detail-title {
		font-size: 1.1rem;
	}

	.ratings-grid {
		grid-template-columns: 1fr;
	}

	.rating-label {
		font-size: 0.85rem;
	}

	.pro-con-grid {
		grid-template-columns: 1fr;
		gap: 16px 0;
	}
}
</style>
