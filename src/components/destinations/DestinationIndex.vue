<!-- Lists every country page (/land) or institution page (/skole), so they can be found. -->
<template>
	<div class="destination-index">
		<h1>{{ $t(isSchool ? "destination.schoolsIndex" : "destination.countriesIndex") }}</h1>
		<ul>
			<li v-for="item in items" :key="item.slug">
				<router-link :to="{ name: isSchool ? 'School' : 'Country', params: { slug: item.slug } }">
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
	text-align: left;
}
h1 {
	font-size: 1.6rem;
	color: var(--first-color);
	text-align: left;
}
ul {
	list-style: none;
	padding: 0;
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
	gap: 8px;
}
a {
	display: block;
	padding: 12px;
	border-radius: 10px;
	border: 1px solid var(--third-color, #dbe2ef);
	background: #fff;
	color: var(--first-color);
	text-decoration: none;
}
</style>
