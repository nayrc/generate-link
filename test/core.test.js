const { test } = require('node:test');
const assert = require('node:assert');
const C = require('../public/sim-core');
const R = require('../public/route-import');
const { resolveRedirects } = require('../resolve-link');

test('missing elevation is interpolated, not read as 0 m', () => {
  const filled = C.fillElevation([[0, 0, null], [0, 0, 100], [0, 0, null], [0, 0, 200], [0, 0, null]]);
  assert.deepStrictEqual(filled.map(p => p[2]), [100, 100, 150, 200, 200]);
  assert.deepStrictEqual(C.fillElevation([[0, 0, null]]).map(p => p[2]), [0]);
});

test('Google Maps directions link gives its waypoints', () => {
  const r = R.parseGoogleMapsUrl('https://www.google.com/maps/dir/-6.2,106.8/-6.3,106.9/');
  assert.strictEqual(r.kind, 'dir');
  assert.deepStrictEqual(r.waypoints, [{ lat: -6.2, lon: 106.8 }, { lat: -6.3, lon: 106.9 }]);
});

test('short link resolver refuses hosts outside the allowlist, also after a redirect', async () => {
  await assert.rejects(resolveRedirects('https://example.com/'));
  const evil = async () => ({ status: 302, headers: { get: () => 'https://example.com/' } });
  await assert.rejects(resolveRedirects('https://maps.app.goo.gl/x', evil));
});
