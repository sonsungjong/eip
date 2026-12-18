import assert from 'node:assert/strict';
import test from 'node:test';
import { practicalTrack } from '../src/lib/curriculum.js';
import { getLectures, getQuizzes, getResourceContent } from '../src/lib/resources.js';

test('practical curriculum links open the matching lecture notes', async () => {
  const theory = practicalTrack.sections.find((section) => section.id === 'theory');
  assert.ok(theory.resources.length > 0);
  for (const { href, title } of theory.resources) {
    const slug = href.split('/').at(-1);
    assert.ok(await getResourceContent('lecture', slug), title);
  }
});

for (const [type, list] of [['lecture', getLectures], ['quiz', getQuizzes]]) {
  test(`${type} links return the same content as the original filenames`, async () => {
    const items = await list();
    assert.ok(items.length > 0);
    for (const { slug } of items) {
      const content = await getResourceContent(type, slug);
      assert.ok(content, slug);
      assert.equal(await getResourceContent(type, encodeURIComponent(slug)), content, slug);
    }
  });
}

test('only exact filenames in the selected collection are accepted', async () => {
  const [{ slug }] = await getLectures();
  const encoded = encodeURIComponent(slug);
  for (const invalid of [null, 'missing.md', '%ZZ.md', '../' + slug, '%2e%2e%2f' + encoded, encodeURIComponent(encoded)]) {
    assert.equal(await getResourceContent('lecture', invalid), null);
  }
  assert.equal(await getResourceContent('quiz', encoded), null);
  assert.equal(await getResourceContent('unknown', encoded), null);
});
