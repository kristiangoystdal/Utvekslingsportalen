<!--
	"Før du drar": a checklist for going on exchange with links to official
	sources. No dates or amounts on purpose: those change and belong on the
	official pages. Ticks are stored only in this browser.
-->
<template>
	<div class="before-page">
		<h1 class="page-title">{{ $t("beforeYouGo.title") }}</h1>
		<p class="page-summary">{{ $t("beforeYouGo.intro") }}</p>

		<div class="progress" role="status">
			<span class="progress-text">{{ $t("beforeYouGo.progress", { done: checked.length, total: items.length }) }}</span>
			<span class="progress-track" aria-hidden="true">
				<span class="progress-fill" :style="{ width: `${(checked.length / items.length) * 100}%` }"></span>
			</span>
			<button v-if="checked.length" type="button" class="reset" @click="reset">{{ $t("beforeYouGo.reset") }}</button>
		</div>

		<ol class="checklist">
			<li v-for="item in items" :key="item.id" class="item" :class="{ done: isChecked(item.id) }">
				<input :id="`check-${item.id}`" type="checkbox" class="item-check" :checked="isChecked(item.id)"
					@change="toggle(item.id)" />
				<div class="item-body">
					<label :for="`check-${item.id}`" class="item-title">{{ $t(`beforeYouGo.items.${item.id}.title`) }}</label>
					<p class="item-text">{{ $t(`beforeYouGo.items.${item.id}.text`) }}</p>
					<div v-if="item.homeUniversityPicker" class="home-picker">
						<label for="home-university" class="home-label">{{ $t("beforeYouGo.homeUniversity") }}</label>
						<select id="home-university" v-model="homeUniversity" class="home-select" @change="saveHome">
							<option value="">{{ $t("beforeYouGo.chooseHomeUniversity") }}</option>
							<option v-for="key in homeKeys" :key="key" :value="key">{{ homeNames[key] }}</option>
						</select>
						<a v-if="homeUniversity" :href="homeLinks[homeUniversity].url" target="_blank" rel="noopener"
							class="item-link external">
							{{ $t("beforeYouGo.homeUniversityLink", { name: homeUniversity }) }}
							<v-icon size="13" aria-hidden="true">mdi-open-in-new</v-icon>
							<span class="sr-only">{{ $t("beforeYouGo.opensInNewTab") }}</span>
						</a>
					</div>
					<p class="item-links">
						<router-link v-for="link in item.internal || []" :key="link.to" :to="link.to" class="item-link">
							{{ $t(`beforeYouGo.${link.label}`) }}
						</router-link>
						<a v-for="id in item.links || []" :key="id" :href="officialLinks[id].url" target="_blank"
							rel="noopener" class="item-link external">
							{{ officialLinks[id].name }}
							<v-icon size="13" aria-hidden="true">mdi-open-in-new</v-icon>
							<span class="sr-only">{{ $t("beforeYouGo.opensInNewTab") }}</span>
						</a>
					</p>
				</div>
			</li>
		</ol>

		<p class="note">{{ $t("beforeYouGo.note", { date: checkedDate }) }}</p>
	</div>
</template>

<script>
import { mapGetters } from "vuex";
import officialLinksData from "../../data/officialLinks.json";
import homeUniversityLinks from "../../data/homeUniversityLinks.json";
import homeUniversities from "../../data/homeUniversities.json";
import { CHECKLIST_ITEMS, HOME_UNIVERSITY_KEY, loadChecked, saveChecked, pickHomeUniversity } from "../../js/checklist";

export default {
	name: "BeforeYouGo",
	data() {
		return {
			items: CHECKLIST_ITEMS,
			officialLinks: officialLinksData.links,
			checked: [],
			homeLinks: homeUniversityLinks.links,
			homeNames: homeUniversities,
			homeKeys: Object.keys(homeUniversities),
			homeUniversity: "",
		};
	},
	computed: {
		...mapGetters(["userData"]),
		checkedDate() {
			const dates = [...Object.values(this.officialLinks), ...Object.values(this.homeLinks)].map((l) => l.checkedAt).sort();
			const date = new Date(`${dates[0]}T00:00:00`);
			return date.toLocaleDateString(this.$i18n.locale === "en" ? "en-GB" : "nb-NO", {
				day: "numeric",
				month: "long",
				year: "numeric",
			});
		},
	},
	watch: {
		// The profile may load after the page; only fill in when nothing is chosen.
		"userData.homeUniversity"(profile) {
			if (!this.homeUniversity) this.homeUniversity = pickHomeUniversity(this.homeKeys, { profile });
		},
	},
	mounted() {
		this.checked = loadChecked();
		let saved = "";
		try {
			saved = localStorage.getItem(HOME_UNIVERSITY_KEY) || "";
		} catch {
			// Storage blocked: start empty.
		}
		this.homeUniversity = pickHomeUniversity(this.homeKeys, { saved, profile: this.userData?.homeUniversity });
	},
	methods: {
		isChecked(id) {
			return this.checked.includes(id);
		},
		toggle(id) {
			this.checked = this.isChecked(id) ? this.checked.filter((c) => c !== id) : [...this.checked, id];
			saveChecked(this.checked);
		},
		saveHome() {
			try {
				localStorage.setItem(HOME_UNIVERSITY_KEY, this.homeUniversity);
			} catch {
				// Storage blocked: the choice lasts for this visit.
			}
		},
		reset() {
			this.checked = [];
			saveChecked([]);
		},
	},
};
</script>

<style scoped>
.before-page {
	max-width: 760px;
	margin: 0 auto;
	padding: 0 16px 32px;
	text-align: left;
}

.progress {
	display: flex;
	align-items: center;
	gap: 12px;
	margin: 16px 0 12px;
	font-size: 0.9rem;
	color: var(--second-color);
}

.progress-track {
	flex: 1;
	height: 6px;
	border-radius: 999px;
	background: rgba(var(--v-theme-primary), 0.12);
	overflow: hidden;
}

.progress-fill {
	display: block;
	height: 100%;
	border-radius: 999px;
	background: rgb(var(--v-theme-primary));
	transition: width 0.3s ease;
}

.reset {
	border: none;
	background: none;
	color: var(--second-color);
	font-size: 0.85rem;
	text-decoration: underline;
	cursor: pointer;
}

.checklist {
	list-style: none;
	margin: 0;
	padding: 0;
	border-radius: 12px;
	border: 1px solid var(--third-color, #dbe2ef);
	background: #fff;
}

.item {
	display: flex;
	gap: 14px;
	padding: 16px 18px;
	border-bottom: 1px solid var(--third-color, #dbe2ef);
}

.item:last-child {
	border-bottom: none;
}

.item-check {
	flex-shrink: 0;
	width: 20px;
	height: 20px;
	margin-top: 2px;
	accent-color: rgb(var(--v-theme-primary));
	cursor: pointer;
}

.item-body {
	flex: 1;
	min-width: 0;
}

.item-title {
	display: block;
	font-weight: 600;
	font-size: 1rem;
	color: var(--first-color);
	cursor: pointer;
}

.done .item-title {
	color: #6b7280;
	text-decoration: line-through;
	text-decoration-color: rgba(107, 114, 128, 0.6);
}

.item-text {
	margin: 4px 0 8px;
	font-size: 0.92rem;
	line-height: 1.5;
	color: #4b5563;
}

.item-links {
	display: flex;
	flex-wrap: wrap;
	gap: 6px 14px;
	margin: 0;
	font-size: 0.9rem;
}

.item-link {
	display: inline-flex;
	align-items: center;
	gap: 3px;
	padding: 0;
	color: var(--second-color);
	font-weight: 500;
	text-decoration: underline;
	text-underline-offset: 3px;
}

.home-picker {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px 12px;
	margin: 0 0 4px;
}

.home-label {
	font-size: 0.85rem;
	font-weight: 600;
	color: #4b5563;
}

.home-select {
	min-width: 0;
	max-width: 100%;
	padding: 7px 32px 7px 12px;
	border: 1px solid var(--third-color, #dbe2ef);
	border-radius: 8px;
	background: #fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%236b7280' stroke-width='1.5'/%3E%3C/svg%3E") no-repeat right 12px center;
	appearance: none;
	font-size: 0.9rem;
	color: var(--first-color);
	cursor: pointer;
}

.home-select:focus-visible {
	outline: 2px solid rgb(var(--v-theme-primary));
	outline-offset: 1px;
}

.note {
	margin: 16px 0 0;
	font-size: 0.85rem;
	color: #6b7280;
}

.sr-only {
	position: absolute;
	width: 1px;
	height: 1px;
	overflow: hidden;
	clip: rect(0 0 0 0);
	white-space: nowrap;
}

@media (max-width: 600px) {
	.before-page {
		padding: 0 8px 24px;
	}

	.item {
		padding: 14px;
		gap: 12px;
	}
}
</style>
