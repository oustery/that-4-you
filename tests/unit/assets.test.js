import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import { MEMORY_PHOTOS } from '../../src/data/photos.js';

const rootUrl = new URL('../../', import.meta.url);
const asset = (path) => new URL(path, rootUrl);

const imagePaths = [
  'public/images/vika.webp',
  'public/images/nemereno-cover.webp',
  ...MEMORY_PHOTOS.map((photo) => `public${photo.src}`),
];

for (const path of imagePaths) {
  test(`${path} exists and contains a WebP image`, () => {
    const file = asset(path);
    assert.ok(statSync(file).size > 1000, `${path} is empty or truncated`);
    const bytes = readFileSync(file);
    assert.equal(bytes.subarray(0, 4).toString('ascii'), 'RIFF');
    assert.equal(bytes.subarray(8, 12).toString('ascii'), 'WEBP');
  });
}

test('memory photo metadata is complete and unique', () => {
  assert.equal(MEMORY_PHOTOS.length, 5);
  assert.equal(new Set(MEMORY_PHOTOS.map((photo) => photo.src)).size, MEMORY_PHOTOS.length);
  for (const photo of MEMORY_PHOTOS) {
    assert.ok(photo.alt.trim().length > 0);
    assert.ok(photo.caption.trim().length > 0);
    assert.ok(Number.isInteger(photo.width) && photo.width > 0);
    assert.ok(Number.isInteger(photo.height) && photo.height > 0);
  }
});

test('public/audio/nemereno.mp3 exists and has an MPEG frame header', () => {
  const file = asset('public/audio/nemereno.mp3');
  const bytes = readFileSync(file);
  assert.ok(bytes.length > 1_000_000, 'The MP3 is missing or unexpectedly small');
  assert.equal(bytes[0], 0xff);
  assert.equal(bytes[1] & 0xe0, 0xe0);
});

test('the application entry point and production config are present', () => {
  for (const path of ['index.html', 'src/main.jsx', 'vite.config.js', 'vercel.json']) {
    assert.ok(statSync(new URL(path, rootUrl)).size > 0, `${path} is missing`);
  }
});

test('Vercel cleanUrls uses a valid SPA fallback for the admin route', () => {
  const config = JSON.parse(readFileSync(asset('vercel.json'), 'utf8'));
  const adminRewrite = config.rewrites.find((rewrite) => rewrite.source === '/admin');
  assert.ok(adminRewrite, 'the /admin rewrite is missing');
  assert.equal(config.cleanUrls, true);
  assert.equal(adminRewrite.destination, '/', 'cleanUrls requires the extensionless SPA fallback');
  assert.ok(config.rewrites.every((rewrite) => !rewrite.destination.endsWith('.html')));
});
