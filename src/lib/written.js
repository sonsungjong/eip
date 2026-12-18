import fs from 'node:fs';
import path from 'node:path';
import { writtenTrack } from './curriculum.js';

const directory = path.join(process.cwd(), 'hwpx', '필기');

function listChapters() {
  const files = fs.existsSync(directory) ? fs.readdirSync(directory, { withFileTypes: true }) : [];
  const notes = new Set(files.filter(file => file.isFile()).map(file => file.name));
  return writtenTrack.chapters.map(chapter => chapter.type === 'download' ? chapter : ({
    ...chapter,
    href: notes.has(chapter.filename) ? `/courses/written/${chapter.number}` : null,
  }));
}

export function getWrittenCourse() {
  const chapters = listChapters();
  const sections = writtenTrack.sections.map(section => ({
    ...section,
    resources: chapters.filter(chapter => chapter.section === section.id && chapter.href),
  }));
  return { ...writtenTrack, chapters, sections, available: chapters.some(chapter => chapter.href) };
}

export function getWrittenChapter(number) {
  const chapter = listChapters().find(item => item.number === number);
  if (!chapter?.href || chapter.type === 'download') return null;
  return { ...chapter, content: fs.readFileSync(path.join(directory, chapter.filename), 'utf8') };
}
