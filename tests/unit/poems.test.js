import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { POEMS } from '../../src/data/poems.js';

const expected = JSON.parse(readFileSync(new URL('./fixtures/poems.json', import.meta.url), 'utf8'));
const content = POEMS.map(({ id, language, stanzas }) => ({ id, language, stanzas }));

test('poem texts match the approved verbatim snapshot', () => {
  assert.deepEqual(content, expected);
});

test('poem ids, languages and stanza counts remain stable', () => {
  assert.deepEqual(POEMS.map((poem) => poem.id), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(POEMS.map((poem) => poem.language), ['ru', 'ru', 'ru', 'be', 'ru', 'ru', 'ru']);
  assert.deepEqual(POEMS.map((poem) => poem.stanzas.length), [4, 2, 2, 5, 7, 7, 4]);
  assert.equal(new Set(POEMS.map((poem) => poem.id)).size, POEMS.length);
  POEMS.forEach((poem) => assert.ok(poem.navLabel.trim().length > 0));
});

test('poem stanzas contain no numbering, separators or accidental empty lines', () => {
  for (const poem of POEMS) {
    for (const stanza of poem.stanzas) {
      assert.ok(stanza.trim().length > 0);
      assert.ok(!stanza.includes('***'));
      assert.ok(!stanza.includes('\n\n'));
      for (const line of stanza.split('\n')) {
        assert.ok(line.trim().length > 0, `Empty line in poem ${poem.id}`);
        assert.equal(line, line.trim(), `Unexpected surrounding whitespace in poem ${poem.id}`);
        assert.doesNotMatch(line, /^\d+[.)]\s/);
      }
    }
  }
});

test('the third new poem keeps its attribution separate from the stanzas', () => {
  assert.equal(POEMS[6].attribution, '~ ilv');
  assert.ok(POEMS.slice(0, 6).every((poem) => poem.attribution === undefined));
  assert.ok(POEMS[6].stanzas.every((stanza) => !stanza.includes('~ ilv')));
});

test('Belarusian orthography is preserved', () => {
  const text = POEMS[3].stanzas.join('\n');
  for (const form of ['вокнамі', 'леў', 'здалёк', 'снягі', 'вазёр']) {
    assert.ok(text.includes(form), `Missing Belarusian form: ${form}`);
  }
  assert.ok(text.startsWith('За вокнамі снежань малюе ўзоры,'));
  assert.ok(!text.includes('вакномі'));
});
