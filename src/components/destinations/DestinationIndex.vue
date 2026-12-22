<!-- Lists every country page (/land) or institution page (/skole), so they can be found. -->
<template>
	<div class="destination-index">
		<h1 class="page-title">{{ $t(isSchool ? "destination.schoolsIndex" : "destination.countriesIndex") }}</h1>
		<ul class="filter-pills">
			<li v-for="item in items" :key="item.slug">
				<router-link class="filter-pill" :to="{ name: isSchool ? 'School' : 'Country', params: { slug: item.slug } }">
					{{ item.label }}
				</router-link>
			</li>
		</ul>
	</div>
</template>

<script>
import { COUNTRIES, SCHOOLS } from "../../js/destinations";

export default {
	name: "DestinationIndex",
	computed: {
		isSchool() {
			return this.$route.name === "Schools";
		},
		items() {
			const rows = this.isSchool
				? SCHOOLS.map((s) => ({ slug: s.slug, label: s.name }))
				: COUNTRIES.map((c) => ({ slug: c.slug, label: this.$t(`countries.${c.key}`) }));
			return rows.sort((a, b) => a.label.localeCompare(b.label, "nb"));
		},
	},
};
</script>

<style scoped>
.destination-index {
	max-width: 900px;
	margin: 0 auto;
	padding: 8px 16px 32px;
}

h1 {
	margin-bottom: 16px;
}

ul {
	list-style: none;
	justify-content: center;
	padding: 0;
}
</style>
