import fs from 'node:fs';
import path from 'node:path';

const resourcesBase = path.join(process.cwd(), 'src', 'app', 'resources');
const lectureDir = path.join(resourcesBase, 'LECTURE');
const quizDir = path.join(resourcesBase, 'TEST');
const categories = {
  c: { directory: 'C', extension: '.c', title: 'C 언어' },
  java: { directory: 'JAVA', extension: '.java', title: 'Java' },
  python: { directory: 'PYTHON', extension: '.py', title: 'Python' },
  sql: { directory: 'SQL', extension: '.sql', title: 'SQL' },
};

function filesIn(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => entry.name);
}

function safeFilename(value) {
  return typeof value === 'string' && value.length > 0 && value.length < 240
    && !value.includes('..') && !/[\\/\0]/.test(value) && path.basename(value) === value;
}

function categoryDirectory(category) {
  const config = Object.hasOwn(categories, category) ? categories[category] : null;
  return config ? path.join(resourcesBase, config.directory) : null;
}

function examLabel(baseId) {
  const match = baseId.match(/(\d{4})_(\d+)_(\d+)/);
  return match ? `${match[1]}년 ${match[2]}회 ${match[3]}번` : baseId;
}

export function isPracticeCategory(category) {
  return typeof category === 'string' && Object.hasOwn(categories, category);
}

export function getCategoryTitle(category) {
  return isPracticeCategory(category) ? categories[category].title : '';
}

export async function getLectures() {
  return filesIn(lectureDir).filter((file) => file.endsWith('.md'))
    .sort((a, b) => a.localeCompare(b, 'ko', { numeric: true }))
    .map((file) => ({ slug: file, title: file.slice(0, -3), category: 'general' }));
}

export async function getQuizzes() {
  return filesIn(quizDir).filter((file) => file.endsWith('.md'))
    .sort((a, b) => a.localeCompare(b, 'ko', { numeric: true }))
    .map((file) => ({ slug: file, title: file.slice(0, -3) }));
}

export async function getTests(category) {
  const directory = categoryDirectory(category);
  if (!directory) return [];
  const { extension, title } = categories[category];
  const groups = new Map();
  for (const file of filesIn(directory).filter((name) => name.endsWith(extension))) {
    const stem = path.basename(file, extension);
    const sqlMatch = category === 'sql' ? stem.match(/^(\d{2})_SQL\d+$/) : null;
    if (category === 'sql' && !sqlMatch) continue;
    const baseId = sqlMatch ? `${sqlMatch[1]}_SQL` : stem.replace(/_[gc]$/, '');
    if (!groups.has(baseId)) {
      groups.set(baseId, {
        slug: baseId,
        title: category === 'sql' ? `SQL 연습 ${Number(sqlMatch[1])}` : examLabel(baseId),
        category,
        language: title,
        files: [],
      });
    }
    groups.get(baseId).files.push({ file, suffix: stem.endsWith('_g') ? '_g' : stem.endsWith('_c') ? '_c' : '' });
  }
  return [...groups.values()].sort((a, b) => category === 'sql'
    ? a.slug.localeCompare(b.slug, undefined, { numeric: true })
    : b.slug.localeCompare(a.slug, undefined, { numeric: true }));
}

export async function getTestVariants(category, baseId) {
  const directory = categoryDirectory(category);
  if (!directory || !safeFilename(baseId) || !/^[A-Za-z0-9_]+$/.test(baseId)) return [];
  const extension = categories[category].extension;
  const files = filesIn(directory).filter((name) => name.endsWith(extension));
  const matched = files.filter((file) => {
    const stem = path.basename(file, extension);
    if (category === 'sql') {
      if (/^\d{2}_SQL$/.test(baseId)) return new RegExp(`^${baseId}\\d+$`).test(stem);
      return stem === baseId;
    }
    return stem === baseId || stem === `${baseId}_g` || stem === `${baseId}_c`;
  });
  const order = { practice_g: 0, practice_c: 1, original: 2, example: 0 };
  return matched.map((filename) => ({
    filename,
    type: category === 'sql' ? 'example' : filename.endsWith(`_g${extension}`) ? 'practice_g'
      : filename.endsWith(`_c${extension}`) ? 'practice_c' : 'original',
    content: fs.readFileSync(path.join(directory, filename), 'utf8'),
    problemImage: getResourceImage(category, path.basename(filename, extension)),
  })).sort((a, b) => order[a.type] - order[b.type] || a.filename.localeCompare(b.filename, undefined, { numeric: true }));
}

export function getResourceImage(category, stem) {
  const directory = categoryDirectory(category);
  if (!directory || !safeFilename(stem) || !/^[A-Za-z0-9_]+$/.test(stem)) return null;
  const filename = `${stem}.png`;
  if (!filesIn(directory).includes(filename)) return null;
  return `data:image/png;base64,${fs.readFileSync(path.join(directory, filename)).toString('base64')}`;
}

export async function getResourceContent(type, slug) {
  const directory = type === 'lecture' ? lectureDir : type === 'quiz' ? quizDir : null;
  if (!directory || typeof slug !== 'string' || !slug.endsWith('.md')) return null;
  // App Router can pass an encoded slug. Only open a filename from the directory listing.
  const filename = filesIn(directory).find((name) => name === slug || encodeURIComponent(name) === slug);
  if (!safeFilename(filename)) return null;
  return fs.readFileSync(path.join(directory, filename), 'utf8');
}
