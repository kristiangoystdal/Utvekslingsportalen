import { describe, it, expect } from "vitest";
import { authErrorKey, isInAppBrowser } from "../src/js/authHelpers.js";

describe("auth helpers", () => {
  it("recognises in-app browsers", () => {
    expect(isInAppBrowser("Mozilla/5.0 (iPhone) Instagram 300.0")).toBe(true);
    expect(isInAppBrowser("Mozilla/5.0 (Linux; Android) musical_ly_2023")).toBe(true);
    expect(isInAppBrowser("Mozilla/5.0 (iPhone) Version/17.0 Safari/604.1")).toBe(false);
  });

  it("maps error codes to messages", () => {
    expect(authErrorKey("auth/invalid-credential", "x")).toBe("notifications.wrongCredentials");
    expect(authErrorKey("auth/popup-closed-by-user", "x")).toBeNull();
    expect(authErrorKey("auth/other", "x")).toBe("x");
  });
});
