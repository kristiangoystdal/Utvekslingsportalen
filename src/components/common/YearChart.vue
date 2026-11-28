<!--
	Column per year for DBH numbers. Hidden values (null) get a dashed
	placeholder and "–", never 0. Values that are a lower bound get "+".
	The latest year is highlighted.
-->
<template>
	<div class="year-chart-wrap">
		<ol class="year-chart" :aria-label="label">
			<li v-for="(y, i) in years" :key="y.year" class="year-col"
				:class="{ latest: i === years.length - 1 }" :title="`${y.year}: ${formatDbhValue(y, true)}`">
				<span class="year-plot">
					<span class="year-value">{{ formatDbhValue(y) }}</span>
					<span class="year-bar" :class="{ hidden: y.value === null }" :style="{ height: barHeight(y.value) }"></span>
				</span>
				<span class="year-label">{{ y.year }}</span>
			</li>
		</ol>
		<p v-if="hasHidden || hasLowerBound" class="legend">
			<span v-if="hasHidden">{{ $t("dbh.tooFewLegend") }}</span>
			<span v-if="hasLowerBound">{{ $t("dbh.atLeastLegend") }}</span>
		</p>
	</div>
</template>

<script>
import dbhFormat from "../../mixins/dbhFormat";

export default {
	name: "YearChart",
	mixins: [dbhFormat],
	props: {
		years: { type: Array, required: true },
		label: { type: String, default: "" },
	},
	computed: {
		max() {
			return Math.max(1, ...this.years.map((y) => y.value || 0));
		},
		hasHidden() {
			return this.years.some((y) => y.value === null);
		},
		hasLowerBound() {
			return this.years.some((y) => y.atLeast);
		},
	},
	methods: {
		barHeight(value) {
			if (value === null) return "8px";
			if (value === 0) return "0";
			return `${Math.max(3, (value / this.max) * 100)}%`;
		},
	},
};
</script>

<style scoped>
.year-chart {
	list-style: none;
	display: grid;
	grid-template-columns: repeat(5, 1fr);
	gap: 0;
	margin: 0;
	padding: 0;
	max-width: 520px;
}

.year-col {
	display: flex;
	flex-direction: column;
	align-items: center;
	min-width: 0;
}

/* Bar area; the value sits just above the bar top. */
.year-plot {
	display: flex;
	flex-direction: column;
	justify-content: flex-end;
	align-items: center;
	width: 100%;
	height: 130px;
	padding-top: 20px;
	border-bottom: 1px solid #d1d5db;
}

.year-value {
	margin-bottom: 4px;
	font-size: 0.8rem;
	font-weight: 600;
	color: #4b5563;
	font-variant-numeric: tabular-nums;
	white-space: nowrap;
}

.year-bar {
	display: block;
	width: 60%;
	max-width: 34px;
	border-radius: 5px 5px 0 0;
	background: rgba(var(--v-theme-primary), 0.45);
	transition: height 0.4s ease;
}

.latest .year-bar {
	background: rgb(var(--v-theme-primary));
}

.latest .year-value {
	color: var(--first-color);
}

.year-bar.hidden {
	background: transparent;
	border: 1.5px dashed rgba(var(--v-theme-primary), 0.55);
	border-bottom: none;
}

.year-label {
	margin-top: 6px;
	font-size: 0.78rem;
	color: #6b7280;
	font-variant-numeric: tabular-nums;
}

.latest .year-label {
	font-weight: 600;
	color: var(--first-color);
}

.legend {
	display: flex;
	flex-wrap: wrap;
	gap: 4px 16px;
	margin: 8px 0 0;
	font-size: 0.78rem;
	color: #6b7280;
}

@media (max-width: 600px) {
	.year-plot {
		height: 110px;
	}

	.year-value {
		font-size: 0.72rem;
	}
}
</style>
