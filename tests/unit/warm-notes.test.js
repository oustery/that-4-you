import assert from 'node:assert/strict';
import test from 'node:test';
import { WARM_NOTES, pickWarmNote } from '../../src/data/warmNotes.js';

test('the jar contains twelve complete and unique notes', () => {
  assert.equal(WARM_NOTES.length, 12);
  assert.equal(new Set(WARM_NOTES.map((note) => note.id)).size, WARM_NOTES.length);
  assert.equal(new Set(WARM_NOTES.map((note) => note.text)).size, WARM_NOTES.length);

  for (const note of WARM_NOTES) {
    assert.ok(note.id.trim().length > 0);
    assert.ok(note.mood.trim().length > 0);
    assert.ok(note.title.trim().length > 0);
    assert.ok(note.text.trim().length > 0);
  }
});

test('notes cover the moments the section promises', () => {
  const byId = new Map(WARM_NOTES.map((note) => [note.id, note]));
  assert.match(byId.get('rest-if-tired').text, /Моя маленькая девочка/);
  assert.match(byId.get('just-because').text, /моё счастье/);
  assert.match(byId.get('forever').text, /Викуся, я люблю тебя/);
});

test('pickWarmNote never returns an excluded note', () => {
  const excludedIds = WARM_NOTES.slice(0, -1).map((note) => note.id);
  assert.equal(pickWarmNote(WARM_NOTES, excludedIds, () => 0).id, WARM_NOTES.at(-1).id);
  assert.equal(pickWarmNote(WARM_NOTES, WARM_NOTES.map((note) => note.id), () => 0), null);
});

test('pickWarmNote maps the injected random value across candidates', () => {
  assert.equal(pickWarmNote(WARM_NOTES, [], () => 0).id, WARM_NOTES[0].id);
  assert.equal(pickWarmNote(WARM_NOTES, [], () => 0.999999).id, WARM_NOTES.at(-1).id);
  assert.equal(pickWarmNote(WARM_NOTES, [], () => 1).id, WARM_NOTES.at(-1).id);
});
