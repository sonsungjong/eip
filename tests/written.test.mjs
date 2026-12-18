import assert from 'node:assert/strict';
import test from 'node:test';
import { getWrittenChapter, getWrittenCourse } from '../src/lib/written.js';

test('written chapters have their own order and progress keys', () => {
  const { chapters, sessions } = getWrittenCourse();
  assert.deepEqual(chapters.slice(0, 3).map(c => `${c.number} ${c.title}`),
    ['00 OT', '01 요구사항 확인', '02 화면 설계']);
  const ids = [...chapters, ...sessions].map(item => item.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('published chapters open from both curriculum and subject lists', () => {
  const { chapters, sections } = getWrittenCourse();
  const notes = sections.flatMap(section => section.resources);
  assert.equal(chapters[1].href, '/courses/written/01');
  assert.match(getWrittenChapter('01').content, /요구사항 확인/);
  for (const chapter of chapters) {
    const note = getWrittenChapter(chapter.number);
    const matches = notes.filter(item => item.id === chapter.id);
    if (chapter.href) {
      assert.ok(note.content.trim());
      assert.deepEqual(matches, [chapter]);
    } else {
      assert.equal(note, null);
      assert.equal(matches.length, 0);
    }
  }
  for (const invalid of ['1', 'not-a-chapter', '../01', '요구사항_확인.md']) {
    assert.equal(getWrittenChapter(invalid), null);
  }
});
