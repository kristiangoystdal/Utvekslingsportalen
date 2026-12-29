<template>
	<div>
		<div class="footer-icons">
			<router-link class="footer-icon" to="/" :aria-label="$t('nav.homeHeader')" @click="removeDropdowns">
				<v-icon size="26px">mdi-home</v-icon>
				<span class="bar-label">{{ $t("nav.homeHeader") }}</span>
			</router-link>
			<router-link class="footer-icon" to="/utvekslinger" :aria-label="$t('nav.programHeader')" @click="removeDropdowns">
				<v-icon size="26px">mdi-airplane-search</v-icon>
				<span class="bar-label">{{ $t("nav.programHeader") }}</span>
			</router-link>
			<a class="footer-icon" :aria-label="$t('nav.menuHeader')" @click="toggleMenu">
				<v-icon size="26px">mdi-menu</v-icon>
				<span class="bar-label">{{ $t("nav.menuHeader") }}</span>
			</a>
			<router-link class="footer-icon" to="/erfaringer" :aria-label="$t('nav.experiencesHeader')" @click="removeDropdowns">
				<v-icon size="26px">mdi-file-document-outline</v-icon>
				<span class="bar-label">{{ $t("nav.experiencesHeader") }}</span>
			</router-link>
			<router-link class="footer-icon" to="/profil" :aria-label="$t('nav.profileHeader')" @click="removeDropdowns">
				<v-icon size="26px">mdi-account</v-icon>
				<span class="bar-label">{{ $t("nav.profileHeader") }}</span>
			</router-link>
		</div>

		<!-- Menu Dropdown -->
		<div v-if="showMenuDropdown">
			<div class="menu-dropdown">
				<div class="profile-content">
					<router-link class="footer-icon" to="/fag" @click="showMenuDropdown = false">
						<v-icon size="30px">mdi-book-education-outline</v-icon>
						<span>{{ $t("nav.coursesHeader") }}</span>
					</router-link>
					<router-link class="footer-icon" to="/statistikk" @click="showMenuDropdown = false">
						<v-icon size="30px">mdi-chart-bar</v-icon>
						<span>{{ $t("nav.statisticsHeader") }}</span>
					</router-link>
					<router-link class="footer-icon" to="/land" @click="showMenuDropdown = false">
						<v-icon size="30px">mdi-earth</v-icon>
						<span>{{ $t("nav.countriesHeader") }}</span>
					</router-link>
					<router-link class="footer-icon" to="/skole" @click="showMenuDropdown = false">
						<v-icon size="30px">mdi-school-outline</v-icon>
						<span>{{ $t("nav.schoolsHeader") }}</span>
					</router-link>
					<router-link class="footer-icon" to="/for-du-drar" @click="showMenuDropdown = false">
						<v-icon size="30px">mdi-clipboard-check-outline</v-icon>
						<span>{{ $t("nav.beforeYouGoHeader") }}</span>
					</router-link>
					<router-link class="footer-icon" to="/faq" @click="showMenuDropdown = false">
						<v-icon size="30px">mdi-chat-question</v-icon>
						<span>{{ $t("nav.faqHeader") }}</span>
					</router-link>
					<router-link class="footer-icon" to="/kontakt" @click="showMenuDropdown = false">
						<v-icon size="30px">mdi-card-account-mail</v-icon>
						<span>{{ $t("nav.contactHeader") }}</span>
					</router-link>
					<router-link class="footer-icon" to="/terms_and_conditions" @click="showMenuDropdown = false">
						<v-icon size="30px">mdi-gavel</v-icon>
						<span>{{ $t("nav.legalHeader") }}</span>
					</router-link>
					<a class="footer-icon" role="button" tabindex="0" @click="openConsent" @keydown.enter="openConsent">
						<v-icon size="30px">mdi-cookie-outline</v-icon>
						<span>{{ $t("consent.settings") }}</span>
					</a>
				</div>
			</div>
		</div>
	</div>
</template>

<script>
import { bannerOpen } from "../../js/consent.js";

export default {
	name: "MobileFooter",
	data() {
		return {
			showMenuDropdown: false,
		};
	},
	methods: {
		toggleMenu() {
			this.showMenuDropdown = !this.showMenuDropdown;
		},
		openConsent() {
			this.showMenuDropdown = false;
			bannerOpen.value = true;
		},
		removeDropdowns() {
			this.showMenuDropdown = false;
		},
	},
};
</script>

<style scoped>
.footer-icons {
	display: flex;
	justify-content: space-around;
	align-items: center;
	background-color: var(--third-color);
	padding: 10px;
	position: fixed;
	bottom: 0;
	width: 100%;
	height: 10vh;
	z-index: 1000;
}

.footer-icon {
	display: flex;
	align-items: center;
	color: var(--second-color);
	height: 7vh;
	text-decoration: none;
}

.footer-icons > .footer-icon {
	flex: 1;
	min-width: 0;
	flex-direction: column;
	justify-content: center;
}

.footer-icons .bar-label {
	font-size: 11px;
	line-height: 1.2;
	margin: 2px 0 0;
	white-space: nowrap;
}

.footer-icon v-icon {
	margin-bottom: 5px;
}

.footer-icon span {
	font-size: 20px;
	margin-left: 10px;
}

.profile-content {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
}

.menu-dropdown {
	position: fixed;
	bottom: 11vh;
	left: 50%;
	transform: translateX(-50%);
	background-color: white;
	box-shadow: 0px 4px 8px rgba(0, 0, 0, 0.1);
	border-radius: 8px;
	z-index: 1001;
	padding: 10px;
	width: 60vw;
	max-width: 90%;
}
</style>

<style scoped>
.menu-dropdown span {
	white-space: nowrap;
}
</style>
