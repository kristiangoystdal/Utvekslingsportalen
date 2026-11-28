<!--
	Optional housing fields for an experience. Collapsed by default so the
	form doesn't look longer than it is; opens by itself when there is data.
-->
<template>
	<v-expansion-panels v-model="open" class="housing-panel" flat>
		<v-expansion-panel value="housing">
			<v-expansion-panel-title>
				<span class="housing-title">
					<v-icon size="18" class="mr-2" aria-hidden="true">mdi-home-outline</v-icon>
					{{ $t("experiences.housingInfo.title") }}
				</span>
			</v-expansion-panel-title>
			<v-expansion-panel-text>
				<p class="housing-intro">{{ $t("experiences.housingInfo.intro") }}</p>
				<div class="housing-grid">
					<v-text-field :model-value="housing.rent" type="number" inputmode="numeric" min="1" step="1"
						:label="$t('experiences.housingInfo.rent')" variant="outlined" density="comfortable"
						:error-messages="errorText('rent')" @update:model-value="set('rent', $event)" />
					<v-autocomplete :model-value="housing.currency" :items="currencies"
						:label="$t('experiences.housingInfo.currency')" variant="outlined" density="comfortable"
						:error-messages="errorText('currency')" autocomplete="off"
						@update:model-value="set('currency', $event || '')" />
					<v-select :model-value="housing.type || null" :items="typeItems" item-title="title" item-value="value"
						:label="$t('experiences.housingInfo.type')" variant="outlined" density="comfortable" clearable
						@update:model-value="set('type', $event || '')" />
					<v-select :model-value="housing.foundVia || null" :items="foundViaItems" item-title="title"
						item-value="value" :label="$t('experiences.housingInfo.foundVia')" variant="outlined"
						density="comfortable" clearable @update:model-value="set('foundVia', $event || '')" />
				</div>
			</v-expansion-panel-text>
		</v-expansion-panel>
	</v-expansion-panels>
</template>

<script>
import { CURRENCIES, HOUSING_TYPES, FOUND_VIA, validateHousing } from "../../../js/housing";

export default {
	name: "ExperienceHousingFields",
	props: {
		housing: { type: Object, required: true },
	},
	emits: ["update:housing"],
	data() {
		const h = this.housing || {};
		return {
			open: h.rent || h.type || h.foundVia ? "housing" : null,
			currencies: CURRENCIES,
		};
	},
	computed: {
		errors() {
			return validateHousing(this.housing);
		},
		typeItems() {
			return HOUSING_TYPES.map((value) => ({ value, title: this.$t(`experiences.housingInfo.types.${value}`) }));
		},
		foundViaItems() {
			return FOUND_VIA.map((value) => ({ value, title: this.$t(`experiences.housingInfo.found.${value}`) }));
		},
	},
	methods: {
		set(key, value) {
			this.$emit("update:housing", { ...this.housing, [key]: value });
		},
		errorText(key) {
			const code = this.errors[key];
			return code ? this.$t(`experiences.housingInfo.${code}`) : "";
		},
	},
};
</script>

<style scoped>
.housing-panel {
	margin-top: 12px;
	border: 1px solid var(--third-color, #dbe2ef);
	border-radius: 10px;
	overflow: hidden;
}

.housing-title {
	display: inline-flex;
	align-items: center;
	font-weight: 600;
	color: var(--first-color);
}

.housing-intro {
	margin: 0 0 12px;
	font-size: 0.9rem;
	color: #4b5563;
}

.housing-grid {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 4px 12px;
}

@media (max-width: 600px) {
	.housing-grid {
		grid-template-columns: 1fr;
	}
}
</style>
