const { test } = require('node:test');
const assert = require('node:assert');
const C = require('../public/planner-core');

test('a month view is made of whole weeks starting on Monday', () => {
  const days = C.visibleDays('month', '2026-12-11');
  assert.strictEqual(days[0], '2026-11-30');
  assert.strictEqual(days[days.length - 1], '2027-01-03');
  assert.strictEqual(days.length % 7, 0);
});

test('a week view has seven days around the date', () => {
  assert.deepStrictEqual(C.visibleDays('week', '2026-12-13').filter((_, i) => i === 0 || i === 6), ['2026-12-07', '2026-12-13']);
});

test('moving a month does not skip short months', () => {
  assert.strictEqual(C.addMonths('2027-01-31', 1), '2027-02-28');
  assert.strictEqual(C.addMonths('2027-01-15', -1), '2026-12-15');
});
