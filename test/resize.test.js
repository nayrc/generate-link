const { test } = require('node:test');
const assert = require('node:assert');
const C = require('../public/resize-core');

test('cropping a 9:16 video to 4:5 fills the width and cuts top and bottom', () => {
  assert.deepStrictEqual(C.place(1080, 1920, 1080, 1350, 'cover'), { x: 0, y: -285, w: 1080, h: 1920 });
  assert.strictEqual(C.place(1080, 1920, 1080, 1350, 'cover', 0).y, 0);
  assert.strictEqual(C.place(1080, 1920, 1080, 1350, 'cover', 1).y, -570);
});

test('showing everything keeps the picture inside the frame', () => {
  const p = C.place(1080, 1920, 1080, 1350, 'contain', 0);
  assert.strictEqual(p.h, 1350);
  assert.strictEqual(p.x, (1080 - p.w) / 2);
});
