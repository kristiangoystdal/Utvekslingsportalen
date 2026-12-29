import { createApp } from "vue";
import App from "./App.vue";
import store from "./js/store";
import vuetify from "./plugins/vuetify";
import router from "./js/router.js";
import { loadAnalytics } from "./js/consent.js";
import { trackErrors } from "./js/analytics.js";
import { trackInteractions } from "./js/interactions.js";
import Vue3Toastify from "vue3-toastify";
import "vue3-toastify/dist/index.css";
import i18n from "./js/i18n.js";
import { i18nMixin } from "./mixins/i18nMixin";

import "./assets/css/main.css";
import "./assets/css/bg.css";
import "./assets/css/btn.css";
import "./assets/css/card.css";
import "./assets/css/dialog.css";
import "./assets/css/footer.css";
import "./assets/css/form.css";
import "./assets/css/navbar.css";
import "./assets/css/txt.css";
import "./assets/css/boxes.css";
import "./assets/css/datatable.css";
import "./assets/css/expansion-panel.css";
import "./assets/css/profile-card.css";
import "./assets/css/custom-toastify.css";

store.dispatch("fetchUser");
loadAnalytics();

const app = createApp(App);
trackErrors(app);
trackInteractions(router);

app
	.use(store)
	.use(vuetify)
	.use(router)
	.use(i18n)
	.mixin(i18nMixin)
	.use(Vue3Toastify, {
		closeOnClick: true,
		pauseOnHover: true,
		position: "bottom-right",
		hideProgressBar: false,
	})
	.mount("#app");
