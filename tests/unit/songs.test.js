import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import test from 'node:test';
import { SONG_GROUPS } from '../../src/data/songs.js';

const rootDir = fileURLToPath(new URL('../../', import.meta.url));
const fromRoot = (path) => join(rootDir, ...path.split('/').filter(Boolean));

test('song groups keep the exact category labels in order', () => {
  assert.deepEqual(SONG_GROUPS.map((group) => group.label), ['О тебе', 'О прошлом', 'О будущем']);
  assert.equal(SONG_GROUPS.length, 3);
  for (const group of SONG_GROUPS) {
    assert.ok(group.note.trim().length > 0, `${group.label} has no association note`);
    assert.ok(group.songs.length > 0, `${group.label} has no songs`);
  }
});

test('the four songs match the requested artists and titles', () => {
  const songs = SONG_GROUPS.flatMap((group) => group.songs);
  assert.equal(songs.length, 4);
  assert.deepEqual(
    songs.map((song) => [song.artist, song.title]),
    [
      ['Лампабикт', 'Немерено'],
      ['Noize MC', 'Выдыхай'],
      ['Хаски', 'Отопление'],
      ['Noize MC', 'Светлая полоса'],
    ],
  );
  assert.equal(new Set(songs.map((song) => song.id)).size, songs.length, 'song ids must be unique');
  assert.deepEqual(SONG_GROUPS.map((group) => group.songs.length), [1, 2, 1]);
});

test('every song has a WebP cover with complete metadata', () => {
  const covers = [];
  for (const group of SONG_GROUPS) {
    for (const song of group.songs) {
      assert.ok(song.cover.startsWith('/images/'), `${song.id} cover must live in public/images`);
      const bytes = readFileSync(fromRoot(`public${song.cover}`));
      assert.ok(bytes.length > 1_000, `${song.cover} is empty or truncated`);
      assert.equal(bytes.subarray(0, 4).toString('ascii'), 'RIFF', `${song.cover} is not a WebP file`);
      assert.equal(bytes.subarray(8, 12).toString('ascii'), 'WEBP', `${song.cover} is not a WebP file`);
      assert.ok(Number.isInteger(song.coverWidth) && song.coverWidth > 0, `${song.id} coverWidth is invalid`);
      assert.ok(Number.isInteger(song.coverHeight) && song.coverHeight > 0, `${song.id} coverHeight is invalid`);
      assert.ok(song.coverAlt.trim().length > 0, `${song.id} coverAlt is missing`);
      covers.push(song.cover);
    }
  }
  assert.equal(new Set(covers).size, covers.length, 'cover paths must be unique');
});

test('every song points to an existing MP3 with an MPEG frame header', () => {
  for (const group of SONG_GROUPS) {
    for (const song of group.songs) {
      assert.ok(song.src.startsWith('/audio/'), `${song.id} must live in public/audio`);
      const bytes = readFileSync(fromRoot(`public${song.src}`));
      assert.ok(bytes.length > 1_000_000, `${song.src} is missing or unexpectedly small`);
      assert.equal(bytes[0], 0xff, `${song.src} lacks a frame sync byte`);
      assert.equal(bytes[1] & 0xe0, 0xe0, `${song.src} lacks a valid MPEG header`);
      assert.ok(statSync(fromRoot(`public${song.src}`)).size > 1_000_000);
    }
  }
});
