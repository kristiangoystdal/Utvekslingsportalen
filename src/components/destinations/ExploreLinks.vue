<!-- Links from the home page to the country and institution overviews. -->
<template>
	<nav class="explore-links">
		<router-link :to="{ name: 'Countries' }">{{ $t("destination.countriesIndex") }}</router-link>
		<router-link :to="{ name: 'Schools' }">{{ $t("destination.schoolsIndex") }}</router-link>
	</nav>
</template>

<script>
export default { name: "ExploreLinks" };
</script>

<style scoped>
.explore-links {
	display: flex;
	flex-wrap: wrap;
	justify-content: center;
	gap: 4px 20px;
	margin: 8px 0 16px;
	font-size: 0.9rem;
}

a {
	margin: 0;
	padding: 0;
}

a:hover {
	text-decoration: underline;
}
</style>
