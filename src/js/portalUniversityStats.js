// Counts of what students have shared in the portal for one university.
// Uses the same rules as the exchange table (Exchanges.vue):
// - courses live in /courses/<exchangeId>, not on the exchange
// - exchanges without courses are not shown, so they are not counted
// - when the semesters were at two universities (sameUniversity false and
//   spring courses exist), autumn belongs to the first and spring to the second

function courseCount(list) {
  if (!list) return 0;
  return Array.isArray(list) ? list.filter(Boolean).length : Object.keys(list).length;
}

export function countPortalExchanges(exchanges, coursesById, country, university) {
  let count = 0;
  let courses = 0;
  for (const [id, ex] of Object.entries(exchanges || {})) {
    if (!ex) continue;
    const c = coursesById?.[id] || ex.courses || {};
    const autumn = courseCount(c.Høst);
    const spring = courseCount(c.Vår);
    const summer = courseCount(c.Sommer);
    const split = !ex.sameUniversity && spring > 0;

    const first = split ? autumn : autumn + spring + summer;
    if (ex.country === country && ex.university === university && first > 0) {
      count += 1;
      courses += first;
    }
    if (split && ex.secondCountry === country && ex.secondUniversity === university) {
      count += 1;
      courses += spring;
    }
  }
  return { exchanges: count, courses };
}
