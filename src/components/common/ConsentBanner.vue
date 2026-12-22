<template>
	<div v-if="bannerOpen" class="consent" role="dialog" aria-labelledby="consent-title">
		<h2 id="consent-title">{{ $t("consent.title") }}</h2>
		<p>
			{{ $t("consent.text") }}
			<router-link to="/terms_and_conditions?tab=privacy">{{ $t("consent.readMore") }}</router-link>
		</p>
		<div class="consent-actions">
			<button type="button" @click="setConsent('no')">{{ $t("consent.decline") }}</button>
			<button type="button" @click="setConsent('yes')">{{ $t("consent.accept") }}</button>
		</div>
	</div>
</template>

<script setup>
import { bannerOpen, setConsent } from "../../js/consent.js";
</script>

<style scoped>
.consent {
	position: fixed;
	left: 16px;
	bottom: 16px;
	z-index: 1500;
	width: min(400px, calc(100vw - 32px));
	padding: 18px 20px;
	border: 1px solid var(--third-color);
	border-radius: 14px;
	background: #fff;
	color: var(--color-text-primary);
	box-shadow: 0 8px 30px rgba(var(--first-color-rgb), 0.2);
}

.consent h2 {
	font-size: 1.05rem;
	margin-bottom: 6px;
}

.consent p {
	font-size: 0.9rem;
	line-height: 1.45;
	margin-bottom: 14px;
}

/* Both choices are equally prominent, so declining is as easy as accepting */
.consent-actions {
	display: flex;
	gap: 10px;
}

.consent-actions button {
	flex: 1;
	padding: 10px;
	border-radius: 8px;
	border: 2px solid var(--first-color);
	background: var(--first-color);
	color: #fff;
	font-weight: 600;
}

@media (max-width: 768px) {
	.consent {
		bottom: calc(10vh + 8px);
	}
}
</style>
