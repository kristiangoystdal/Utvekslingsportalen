import { describe, it, expect } from "vitest";
import {
  buildCountryIndex,
  findExactMatches,
  seedMapping,
  checkMapping,
  unmatchedKeys,
  suggestMatches,
  invertMapping,
  similarity,
} from "../../scripts/dbh/universityMapping.js";
import realMapping from "../../src/data/dbh/universityMapping.json";
import realUniversities from "../../src/data/universities.json";

const portal = {
  Belgium: {
    "KU Leuven": { original_name: "KU Leuven", english_name: "Catholic University of Leuven" },
    "Universiteit Gent": { original_name: "Universiteit Gent", english_name: "Ghent University" },
  },
  Portugal: {
    "Instituto Superior Técnico": {
      original_name: "Instituto Superior Técnico",
      english_name: "Higher Technical Institute",
    },
  },
  "Costa Rica": {
    "Universidad de Costa Rica": { original_name: "Universidad de Costa Rica", english_name: "University of Costa Rica" },
  },
};
const codes = { Belgium: "BE", Portugal: "PT" };
const countryByCode = buildCountryIndex(portal, codes);

describe("country index", () => {
  it("maps codes to portal countries, including ones missing from countriesInformation", () => {
    expect(countryByCode).toEqual({ BE: "Belgium", PT: "Portugal", CR: "Costa Rica" });
  });
});

describe("exact matches", () => {
  it("matches original and English names in the same country, ignoring case and spacing", () => {
    expect(findExactMatches("BE|KU Leuven", portal, countryByCode)).toEqual([
      { country: "Belgium", university: "KU Leuven" },
    ]);
    expect(findExactMatches("BE|ghent  university", portal, countryByCode)).toEqual([
      { country: "Belgium", university: "Universiteit Gent" },
    ]);
  });

  it("does not match across countries or on near-identical names", () => {
    expect(findExactMatches("PT|KU Leuven", portal, countryByCode)).toEqual([]);
    // Missing accent is not identical: left for manual review.
    expect(findExactMatches("PT|Instituto Superior Tecnico", portal, countryByCode)).toEqual([]);
    expect(findExactMatches("XX|KU Leuven", portal, countryByCode)).toEqual([]);
  });
});

describe("seedMapping", () => {
  it("adds identical names and never overwrites existing entries", () => {
    const existing = {
      "BE|KU Leuven": null,
      "BE|Gent manual": { country: "Belgium", university: "Universiteit Gent" },
    };
    const { mapping, added } = seedMapping(
      existing,
      ["BE|KU Leuven", "BE|Ghent University", "PT|Instituto Superior Tecnico"],
      portal,
      countryByCode,
    );
    expect(mapping["BE|KU Leuven"]).toBeNull();
    expect(mapping["BE|Ghent University"]).toEqual({ country: "Belgium", university: "Universiteit Gent" });
    expect(mapping["BE|Gent manual"]).toEqual(existing["BE|Gent manual"]);
    expect("PT|Instituto Superior Tecnico" in mapping).toBe(false);
    expect(added).toEqual(["BE|Ghent University"]);
  });
});

describe("checkMapping and report helpers", () => {
  const mapping = {
    "BE|KU Leuven": { country: "Belgium", university: "KU Leuven" },
    "BE|K.U. Leuven": { country: "Belgium", university: "KU Leuven" },
    "BE|Gone": { country: "Belgium", university: "Universiteit Gent" },
    "BE|Typo": { country: "Belgium", university: "Does not exist" },
    "BE|Belgia": null,
  };
  const dbhKeys = ["BE|KU Leuven", "BE|K.U. Leuven", "BE|Typo", "BE|Belgia", "BE|Unknown"];

  it("reports broken targets, stale names and shared targets", () => {
    const { errors, stale, shared } = checkMapping(mapping, dbhKeys, portal);
    expect(errors.map((e) => e.key)).toEqual(["BE|Typo"]);
    expect(stale).toEqual(["BE|Gone"]);
    expect(shared).toEqual([{ target: "Belgium|KU Leuven", keys: ["BE|KU Leuven", "BE|K.U. Leuven"] }]);
  });

  it("treats null as decided and missing as unmatched", () => {
    expect(unmatchedKeys(mapping, dbhKeys)).toEqual(["BE|Unknown"]);
  });

  it("inverts the mapping for lookups from the portal side", () => {
    expect(invertMapping(mapping)["Belgium|KU Leuven"]).toEqual(["BE|KU Leuven", "BE|K.U. Leuven"]);
    expect(invertMapping(mapping)["Belgium|Belgia"]).toBeUndefined();
  });

  it("ranks suggestions by name similarity within the country", () => {
    const [first] = suggestMatches("PT|Instituto Superior Tecnico", portal, countryByCode);
    expect(first.university).toBe("Instituto Superior Técnico");
    expect(first.score).toBe(1);
    expect(similarity("abc", "")).toBe(0);
  });
});

describe("universityMapping.json", () => {
  it("only points at universities that exist in the portal", () => {
    const { errors } = checkMapping(realMapping.universities, [], realUniversities.universities);
    expect(errors).toEqual([]);
  });

  it("uses CC|name keys", () => {
    for (const key of Object.keys(realMapping.universities)) {
      expect(key).toMatch(/^[A-Z]{2}\|\S/);
    }
  });
});
