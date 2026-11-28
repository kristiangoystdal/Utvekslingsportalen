// Formatting for DBH numbers. Hidden values (null) are never shown as 0:
// "–" where space is tight, "for få til å vises" where there is room.
// Lower bounds (several DBH spellings, one hidden) get "+" / "minst".
export default {
  computed: {
    numberLocale() {
      return this.$i18n.locale === "en" ? "en-GB" : "nb-NO";
    },
  },
  methods: {
    formatDbhValue(entry, long = false) {
      if (entry.value === null) return long ? this.$t("dbh.tooFew") : "–";
      const n = entry.value.toLocaleString(this.numberLocale);
      if (entry.atLeast) return long ? this.$t("dbh.atLeast", { n }) : `${n}+`;
      return n;
    },
  },
};
