<template>
	<div>
		<div class="auth-intro">
			<h1 class="sr-only">{{ login ? $t("auth.loginTitle") : $t("auth.registerTitle") }}</h1>
			<p class="auth-reason">{{ reason }}</p>
		</div>
		<div class="login-container">
			<v-card class="auth-card" elevation="1">
				<div class="auth-tabs">
					<button class="auth-tab" :class="{ active: login }" @click="login = true">
						{{ $t("auth.loginTitle") }}
					</button>
					<button class="auth-tab" :class="{ active: !login }" @click="login = false">
						{{ $t("auth.registerTitle") }}
					</button>
				</div>

				<v-card-text>
					<p v-if="inAppBrowser" class="in-app-note">{{ $t("auth.inAppBrowser") }}</p>
					<template v-else>
						<v-btn class="action-btn google-btn" variant="outlined" @click="loginWithGoogle">
							<img class="icon-spacing" src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" width="20" height="20" />
							{{ $t("auth.continueWithGoogle") }}
						</v-btn>
						<p class="google-terms">
							{{ $t("auth.googleTerms") }}
							<a href="/terms_and_conditions" target="_blank" rel="noopener noreferrer">{{ $t("auth.termsAndConditions") }}</a>
						</p>
					</template>

					<div class="or-divider">
						<v-divider></v-divider>
						<span class="or-text">{{ $t("auth.or") }}</span>
						<v-divider></v-divider>
					</div>

					<v-form v-if="login" @submit.prevent="loginWithEmail">
						<v-text-field :label="$t('auth.email')" v-model="email" type="email" required variant="outlined" hide-details
							autocomplete="username"></v-text-field>
						<br />
						<v-text-field :label="$t('auth.password')" v-model="password" type="password" required variant="outlined"
							hide-details autocomplete="current-password"></v-text-field>
						<div class="forgot-password-wrapper">
							<button type="button" @click="sendResetPasswordEmail" class="forgot-password-link">
								{{ $t("auth.forgotPassword") }}
							</button>
						</div>
						<br />
						<v-btn class="action-btn" color="primary" variant="outlined" type="submit">
							{{ $t("actions.signIn") }}
						</v-btn>
					</v-form>

					<v-form v-else @submit.prevent="registerWithEmail">
						<v-text-field :label="$t('auth.name')" v-model="name" type="text" required variant="outlined" hide-details
							autocomplete="name" />
						<br />
						<v-text-field :label="$t('auth.email')" v-model="email" type="email" required variant="outlined" hide-details
							autocomplete="username" />
						<br />
						<v-text-field :label="$t('auth.password')" v-model="password" type="password" required variant="outlined"
							:hint="$t('auth.passwordHint')" persistent-hint autocomplete="new-password" />

						<v-checkbox v-model="acceptTerms" required>
							<template #label>
								<span>
									{{ $t("auth.acceptTermsLabel") }}
									<a href="/terms_and_conditions" target="_blank" rel="noopener noreferrer">
										{{ $t("auth.termsAndConditions") }}
									</a>
								</span>
							</template>
						</v-checkbox>

						<v-btn class="action-btn" color="primary" variant="outlined" type="submit" :disabled="!isFormValid">
							{{ $t("actions.register") }}
						</v-btn>
					</v-form>

				</v-card-text>
			</v-card>
		</div>
	</div>
</template>

<script>
import { track } from "../../js/analytics.js";
import { safeRedirect } from "../../js/safeRedirect";
import { authErrorKey, isInAppBrowser } from "../../js/authHelpers";
import { auth, provider } from "../../js/firebaseConfig";
import { signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, sendPasswordResetEmail } from "firebase/auth";
import { getDatabase, ref, set } from "firebase/database"; // ✅ new imports for Realtime Database

import { toast } from "vue3-toastify";
import "vue3-toastify/dist/index.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default {
	data() {
		return {
			name: "",
			email: "",
			password: "",
			login: true,
			acceptTerms: false,
			inAppBrowser: isInAppBrowser(navigator.userAgent),
		};
	},
	computed: {
		reason() {
			const redirect = String(this.$route.query.redirect || "");
			return this.$t(redirect.includes("tab=exchange") ? "auth.reasonExchange" : "auth.reason");
		},
		isFormValid() {
			const isPasswordValid = this.password.length >= 6 && this.password.length <= 50;
			const isEmailValid = EMAIL_REGEX.test(this.email);
			const isNameValid = this.name.length <= 50 && this.name.length > 0;
			return isPasswordValid && isEmailValid && isNameValid && this.acceptTerms;
		},
	},
	methods: {
		async loginWithGoogle() {
			try {
				const result = await signInWithPopup(auth, provider);
				const user = result.user;
				track("login", { method: "google" });

				this.$router.push(safeRedirect(this.$route.query.redirect));
			} catch (error) {
				console.error("Error during sign-in:", error);
				this.showAuthError(error, "notifications.loginFailure");
			}
		},
		async loginWithEmail() {
			try {
				const email = this.email;
				const password = this.password;

				await signInWithEmailAndPassword(auth, email, password);
				track("login", { method: "email" });
				this.$router.push(safeRedirect(this.$route.query.redirect));
			} catch (error) {
				console.error("Error during email sign-in:", error);
				this.showAuthError(error, "notifications.loginFailure");
			}
		},
		async registerWithEmail() {
			try {
				if (!this.name) {
					toast.error(this.$t("notifications.registerNameRequired"));
					return;
				} else if (this.password.length < 6) {
					toast.error(this.$t("notifications.registerPasswordLength"));
					return;
				} else if (!EMAIL_REGEX.test(this.email)) {
					toast.error(this.$t("notifications.registerEmailInvalid"));
					return;
				}

				const { email, password } = this;

				// 1️⃣ Create the user and get the user object immediately
				const userCredential = await createUserWithEmailAndPassword(auth, email, password);
				const user = userCredential.user;

				// 2️⃣ Wait for Firebase to confirm that the session is ready
				await new Promise((resolve) => {
					const unsubscribe = auth.onAuthStateChanged((currentUser) => {
						if (currentUser) {
							unsubscribe();
							resolve(currentUser);
						}
					});
				});

				// 3️⃣ Safely create the user profile after the user is ready
				await this.createUserProfile(user);

				toast.success(this.$t("notifications.registerSuccess"));
				track("sign_up", { method: "email" });
				this.$router.push(safeRedirect(this.$route.query.redirect));
			} catch (error) {
				console.error("Error during email registration:", error);
				this.showAuthError(error, "errors.registerFailure");
			}
		},
		showAuthError(error, fallback) {
			const key = authErrorKey(error?.code, fallback);
			if (key) toast.error(this.$t(key));
		},
		async createUserProfile(user) {
			try {
				const displayName = this.name;
				await updateProfile(user, { displayName });

				const db = getDatabase();
				await set(ref(db, "users/" + user.uid), {
					displayName: displayName,
					email: user.email,
				});
			} catch (error) {
				console.error("Error creating user profile:", error);
			}
		},
		async sendResetPasswordEmail() {
			if (this.email) {
				sendPasswordResetEmail(auth, this.email)
					.then(() => {
						toast.success(this.$t("notifications.passwordResetEmailSent"));
					})
					.catch((error) => {
						console.error("Error sending password reset email: ", error);
						toast.error(this.$t("notifications.passwordResetEmailFailure"));
					});
			} else {
				toast.error(this.$t("notifications.enterEmailForPasswordReset"));
			}
		},
	},
};
</script>

<style scoped>
.login-container {
	display: flex;
	justify-content: center;
	align-items: center;
}

.auth-card {
	width: 420px;
	border-radius: 12px;
	overflow: hidden;
}

.auth-tabs {
	display: flex;
	border-bottom: 2px solid var(--third-color, #dbe2ef);
}

.auth-tab {
	flex: 1;
	padding: 16px 0;
	border: none;
	background: transparent;
	cursor: pointer;
	font-size: 16px;
	font-weight: 500;
	color: var(--text-color, #999);
	transition: color 0.2s, border-color 0.2s;
	border-bottom: 3px solid transparent;
	margin-bottom: -2px;
}

.auth-tab.active {
	color: var(--second-color, #3f72af);
	border-bottom-color: var(--second-color, #3f72af);
	font-weight: 600;
}

.auth-tab:hover:not(.active) {
	color: var(--second-color, #3f72af);
	opacity: 0.7;
}

.action-btn {
	width: 100%;
	font-size: 16px;
	margin: 10px auto;
	text-transform: none;
}

.icon-spacing {
	margin-right: 8px;
}

.forgot-password-wrapper {
	text-align: right;
	margin-top: 10px;
}

.auth-intro {
	text-align: center;
	margin: 0 auto 8px;
	max-width: 420px;
	padding: 0 16px;
}

.sr-only {
	position: absolute;
	width: 1px;
	height: 1px;
	overflow: hidden;
	clip: rect(0, 0, 0, 0);
}

.auth-reason,
.google-terms,
.in-app-note {
	font-size: 0.85rem;
	color: #4b5563;
}

.google-terms {
	margin-top: 12px;
	text-align: center;
	line-height: 1.5;
}

.google-terms a {
	color: rgb(var(--v-theme-primary));
	text-decoration: underline;
}

.forgot-password-link {
	background: transparent;
	border: none;
	padding: 0;
	color: var(--second-color);
	text-decoration: none;
	cursor: pointer;
	font-size: 13px;
}

.forgot-password-link:hover {
	text-decoration: underline;
}

.or-divider {
	display: flex;
	align-items: center;
	gap: 12px;
	margin: 20px 0 16px;
}

.or-text {
	color: var(--text-color, #999);
	font-size: 14px;
	white-space: nowrap;
}

.action-btn.google-btn {
	min-height: 48px;
	margin: 8px 0 0;
	border: 1px solid #747775;
	background: #fff;
	color: #1f1f1f;
	text-transform: none;
	font-weight: 600;
}

/* --- MOBILE RESPONSIVE --- */
@media (max-width: 768px) {
	.auth-card {
		width: 90%;
	}

	.action-btn {
		font-size: auto;
		width: 100%;
		margin: 0px auto;
		display: flex;
		justify-content: center;
		align-items: center;
	}

	.icon-spacing {
		margin-right: 4px;
	}
}

.v-checkbox a {
	color: rgb(var(--v-theme-primary));
	font-weight: 600;
	text-decoration: underline;
}
</style>
