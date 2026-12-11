const { test, before, after } = require('node:test');
const assert = require('node:assert');
const app = require('../server');

let server, base;
before(() => new Promise(done => {
  server = app.listen(0, () => { base = `http://localhost:${server.address().port}`; done(); });
}));
after(() => { server.close(); });

test('the home page is the ride app', async () => {
  const res = await fetch(base + '/');
  assert.strictEqual(res.status, 200);
  assert.match(await res.text(), /<title>Gowesementara<\/title>/);
});

test('the old address redirects to the home page', async () => {
  const res = await fetch(base + '/flyover.html', { redirect: 'manual' });
  assert.strictEqual(res.status, 301);
  assert.strictEqual(res.headers.get('location'), '/');
});

test('the resolver rejects links that are not Google Maps', async () => {
  const res = await fetch(base + '/api/resolve?url=' + encodeURIComponent('https://example.com/'));
  assert.strictEqual(res.status, 400);
});
