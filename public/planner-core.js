/* Planner: pure helpers (no DOM). Dates are "YYYY-MM-DD" strings, computed in UTC so no time zone can shift a day. */
(function (root) {
  'use strict';
  const toDate = s => new Date(s + 'T00:00:00Z');
  const toKey = d => d.toISOString().slice(0, 10);
  const addDays = (key, n) => { const d = toDate(key); d.setUTCDate(d.getUTCDate() + n); return toKey(d); };
  const weekStart = key => addDays(key, -((toDate(key).getUTCDay() + 6) % 7));   // weeks start on Monday
  // same day number in another month, clamped (31 Jan + 1 month -> 28/29 Feb)
  function addMonths(key, n) {
    const d = toDate(key), day = d.getUTCDate();
    d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n);
    const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    d.setUTCDate(Math.min(day, last));
    return toKey(d);
  }
  // days shown on screen: one week, or the whole weeks that cover the month
  function visibleDays(view, key) {
    let from, to;
    if (view === 'week') { from = weekStart(key); to = addDays(from, 6); }
    else {
      const first = key.slice(0, 8) + '01';
      from = weekStart(first);
      to = addDays(weekStart(addDays(addMonths(first, 1), -1)), 6);
    }
    const days = [];
    for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
    return days;
  }
  const api = { toDate, addDays, addMonths, weekStart, visibleDays };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PlannerCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
