const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { readBounds, saveBounds } = require('./window-bounds');

function profile(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'noteeditor-window-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const primary = { x: 0, y: 24, width: 1440, height: 876 };
const secondary = { x: -1920, y: 0, width: 1920, height: 1080 };

test('saves normal bounds before close returns and restores negative monitor coordinates', (t) => {
  const dir = profile(t);
  const bounds = { x: -1400, y: 30, width: 900, height: 650 };
  assert.equal(readBounds(dir, [primary]), undefined);
  saveBounds(dir, bounds);
  assert.deepEqual(readBounds(dir, [primary, secondary]), bounds);
  saveBounds(dir, { ...bounds, width: 920 });
  assert.deepEqual(readBounds(dir, [primary, secondary]), { ...bounds, width: 920 });
});

test('keeps restored windows reachable after a display disconnect or resolution change', (t) => {
  const dir = profile(t);
  saveBounds(dir, { x: -1800, y: 10, width: 1600, height: 1000 });
  assert.deepEqual(readBounds(dir, [primary]), { width: 1440, height: 876 });
  saveBounds(dir, { x: 1300, y: 800, width: 900, height: 650 });
  assert.deepEqual(readBounds(dir, [primary]), { x: 540, y: 250, width: 900, height: 650 });
});

test('ignores malformed bounds, unsupported sizes and a missing display', (t) => {
  const dir = profile(t);
  for (const data of [
    '{',
    'null',
    '{}',
    '{"x":0,"y":0,"width":0,"height":-1}',
    '{"x":"0","y":0,"width":1000,"height":650}',
  ]) {
    fs.writeFileSync(path.join(dir, 'window-bounds.json'), data);
    assert.equal(readBounds(dir, [primary]), undefined);
  }
  saveBounds(dir, { x: 0, y: 0, width: 900, height: 650 });
  assert.equal(readBounds(dir, []), undefined);
});
