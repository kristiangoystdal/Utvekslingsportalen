import { describe, it, expect } from "vitest";
import { describeClick } from "../src/js/interactions.js";

function el(html) {
  document.body.innerHTML = html;
  return document.querySelector("[data-test]") || document.body.firstElementChild;
}

describe("click tracking", () => {
  it("names buttons by their text, also when an inner element is pressed", () => {
    expect(describeClick(el('<button><span data-test>  Last   opp </span></button>'), "/")).toEqual({ click_label: "Last opp", click_kind: "button" });
  });

  it("drops query strings from links and hides e-mail addresses", () => {
    expect(describeClick(el('<a href="/fag?q=hemmelig">Fag</a>'), "/").click_label).toBe("/fag");
    expect(describeClick(el('<a href="mailto:ola@example.com">Kontakt</a>'), "/").click_label).toBe("mailto");
    expect(describeClick(el("<button>ola@example.com</button>"), "/").click_label).toBe("[email]");
  });

  it("does not read list rows on the profile page, or anything in fields", () => {
    expect(describeClick(el('<div class="v-list-item">Ola Nordmann</div>'), "/profil").click_label).toBe("(uten tekst)");
    expect(describeClick(el('<input value="hemmelig">'), "/")).toBeNull();
  });
});
