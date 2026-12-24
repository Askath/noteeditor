const assert = require('node:assert/strict');
const test = require('node:test');
const releaseVersion = require('./release-version.cjs');

test('converts valid calendar tags to numeric app versions', () => {
  assert.equal(releaseVersion('v26.12.25'), '26.12.25');
  assert.equal(releaseVersion('v27.01.05'), '27.1.5');
  assert.equal(releaseVersion('v00.02.29'), '0.2.29');
});

test('rejects malformed tags and nonexistent dates', () => {
  for (const tag of [
    '26.12.25',
    'v26.1.01',
    'v26.12.25-beta',
    'v26.02.29',
    'v26.13.01',
    'v26.04.31',
  ]) {
    assert.throws(() => releaseVersion(tag), /Invalid release tag/, tag);
  }
});
