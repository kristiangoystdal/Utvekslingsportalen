import { describe, it, expect, beforeAll } from "vitest";
import { mount } from "@vue/test-utils";
import { createVuetify } from "vuetify";
import * as components from "vuetify/components";
import * as directives from "vuetify/directives";
import { createI18n } from "vue-i18n";
import no from "../src/languages/no/experiences.json";
import ExperienceHousingFields from "../src/components/experiences/steps/ExperienceHousingFields.vue";

beforeAll(() => {
  globalThis.ResizeObserver ||= class { observe() {} unobserve() {} disconnect() {} };
});

function mountFields(housing) {
  const vuetify = createVuetify({ components, directives });
  const i18n = createI18n({ legacy: true, locale: "no", messages: { no: { experiences: no } } });
  return mount(ExperienceHousingFields, { props: { housing }, global: { plugins: [vuetify, i18n] } });
}

describe("ExperienceHousingFields", () => {
  it("starts collapsed when empty and open when there is data", () => {
    expect(mountFields({ rent: "", currency: "EUR", type: "", foundVia: "" }).vm.open).toBeNull();
    expect(mountFields({ rent: 650, currency: "EUR", type: "", foundVia: "" }).vm.open).toBe("housing");
  });

  it("emits the whole object with the changed field", async () => {
    const wrapper = mountFields({ rent: "", currency: "EUR", type: "", foundVia: "" });
    wrapper.vm.set("type", "homestay");
    expect(wrapper.emitted("update:housing")[0][0]).toEqual({ rent: "", currency: "EUR", type: "homestay", foundVia: "" });
  });

  it("shows translated errors for an invalid rent", () => {
    const wrapper = mountFields({ rent: -3, currency: "EUR", type: "", foundVia: "" });
    expect(wrapper.vm.errorText("rent")).toBe(no.housingInfo.rentInvalid);
    expect(wrapper.vm.errorText("currency")).toBe("");
  });
});
