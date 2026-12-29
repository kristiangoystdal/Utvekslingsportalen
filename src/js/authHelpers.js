// Google blocks its sign-in inside the browsers built into apps like Instagram
// and TikTok, so the login page asks those visitors to open a real browser.
export function isInAppBrowser(userAgent = "") {
  return /Instagram|FBAN|FBAV|musical_ly|BytedanceWebview|TikTok|Snapchat|LinkedInApp/i.test(userAgent);
}

const MESSAGES = {
  "auth/invalid-credential": "notifications.wrongCredentials",
  "auth/wrong-password": "notifications.wrongCredentials",
  "auth/user-not-found": "notifications.wrongCredentials",
  "auth/email-already-in-use": "notifications.emailInUse",
  "auth/too-many-requests": "notifications.tooManyRequests",
  // Closing the Google window is not an error.
  "auth/popup-closed-by-user": null,
  "auth/cancelled-popup-request": null,
};

export function authErrorKey(code, fallback) {
  return code in MESSAGES ? MESSAGES[code] : fallback;
}
