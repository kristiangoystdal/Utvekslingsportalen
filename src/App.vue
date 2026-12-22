<template>
	<div class="background-container">
		<div class="background-image"></div>
		<div class="content-container">
			<a class="skip-link" href="#main-content">{{ $t("actions.skipToContent") }}</a>
			<DisclaimerBanner></DisclaimerBanner>
			<header>
				<Header></Header>
			</header>
			<ConsentBanner />
			<div id="app">
				<main id="main-content" tabindex="-1">
					<router-view></router-view>
				</main>
			</div>
			<div v-if="!isDesktop">
				<br><br>
				<MobileFooter></MobileFooter>
			</div>
		</div>
		<div v-if="isDesktop" class="footer-container">
			<Footer></Footer>
		</div>
	</div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from "vue";
import { useStore } from "vuex";
import Header from "./components/common/Header.vue";
import MobileFooter from "./components/common/mobileFooter.vue";
import Footer from "./components/common/Footer.vue";
import ConsentBanner from "./components/common/ConsentBanner.vue";
import DisclaimerBanner from "./components/common/DisclaimerBanner.vue";

const store = useStore();
const isDesktop = ref(window.innerWidth >= 769);

const handleResize = () => {
	isDesktop.value = window.innerWidth >= 769;
};

const handleKeydown = (e) => {
	if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === "KeyL") {
		e.preventDefault();
		const adminId = import.meta.env.VITE_ADMIN_USER_ID;
		const uid = store.getters.user?.uid;
		if (uid && uid === adminId) {
			sessionStorage.clear();
			window.location.reload();
		}
	}
};

onMounted(() => {
	window.addEventListener("resize", handleResize);
	window.addEventListener("keydown", handleKeydown);
});

onUnmounted(() => {
	window.removeEventListener("resize", handleResize);
	window.removeEventListener("keydown", handleKeydown);
});
</script>

<style scoped>
.background-container {
	display: flex;
	flex-direction: column;
	min-height: 100vh;
	position: relative;
	width: 100%;
	overflow: hidden;
}

.background-image {
	position: fixed;
	top: 0;
	left: 0;
	width: 100%;
	height: 100%;
	background-image: url("@/assets/images/bg.webp");
	background-size: cover;
	/* Covers the full width */
	background-repeat: repeat-y;
	/* Repeats the image vertically */
	opacity: 0.3;
	/* Make the image 50% transparent */
	z-index: -1;
	/* Ensure the background image is behind other content */
}

.content-container {
	flex: 1;
	/* Ensures that this container takes up available space */
	position: relative;
	z-index: 1;
	/* Ensure content is above the background image */
	padding-bottom: 50px;
	/* Add padding to avoid overlap with footer */
}

.footer-container {
	width: 100%;
	flex-shrink: 0;
	/* Prevents the footer from shrinking */
}

/* Hidden until focused with the keyboard */
.skip-link {
	position: absolute;
	left: 12px;
	top: -60px;
	z-index: 2000;
	padding: 10px 16px;
	border-radius: 8px;
	background: var(--first-color);
	color: #fff;
	font-weight: 600;
	transition: top 0.15s;
}

.skip-link:focus {
	top: 12px;
}

#main-content:focus {
	outline: none;
}

#app {
	margin: 5vw auto;
	padding: 0 1rem;
	max-width: 1200px;
	width: 90%;
	overflow-x: hidden;
}

header {
	line-height: 1.5;
}

.logo {
	display: block;
	margin: 0 auto 2rem;
}

@media (min-width: 769px) {
	header {
		display: flex;
		align-items: center;
		padding-right: calc(var(--section-gap) / 2);
	}

	.logo {
		margin: 0 2rem 0 0;
	}

	header .wrapper {
		display: flex;
		align-items: flex-start;
		flex-wrap: wrap;
	}
}

.mobile-warning {
	display: none;
	text-align: center;
	background-color: #ffcc00;
	color: #000;
	padding: 1rem;
	font-size: 1.2rem;
	position: fixed;
	width: 100%;
	bottom: 0;
	left: 0;
	z-index: 1000;
}

@media (max-width: 768px) {
	.mobile-warning {
		display: block;
	}

	#app {
		margin-bottom: 10vh;
		padding: 0;
	}
}
</style>
