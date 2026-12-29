import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const generator = fileURLToPath(new URL('../generateStoryCatalogue.mjs', import.meta.url));

function addStory(root, id, title) {
  const dir = path.join(root, 'public', 'stories', id);
  mkdirSync(path.join(dir, 'chapters'), { recursive: true });
  writeFileSync(path.join(dir, 'chapters', 'one.md'), '<!-- block:opening -->\nA short page.\n');
  writeFileSync(
    path.join(dir, 'book.json'),
    JSON.stringify({
      schemaVersion: 1,
      id,
      title,
      description: 'Independent title introduced on a parallel Story House branch.',
      author: 'Integration test',
      tags: [],
      discovery: { format: 'storybook', genres: [], audiences: [], length: 'short' },
      publication: { status: 'published' },
      rights: { text: { status: 'original', source: 'ENG-WP2.5 integration fixture' } },
      chapters: [{ id: 'one', title: 'Opening', path: 'chapters/one.md' }],
    }),
  );
}

function generate(order) {
  const root = mkdtempSync(path.join(tmpdir(), 'unicorn-parallel-stories-'));
  try {
    addStory(root, 'middle', 'Middle Story');
    for (const title of order) addStory(root, title.id, title.title);
    execFileSync(process.execPath, [generator], { cwd: root });
    const catalogue = readFileSync(path.join(root, 'public', 'stories', 'catalogue.json'), 'utf8');
    execFileSync(process.execPath, [generator, '--check'], { cwd: root });
    return catalogue;
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('real Story House catalogue generator preserves both branches in either integration order', () => {
  const alice = { id: 'alice-new', title: 'Alice New Edition' };
  const lion = { id: 'lion-new', title: 'The Lion Revisited' };
  const forward = generate([alice, lion]);
  const reverse = generate([lion, alice]);
  assert.equal(forward, reverse);
  const catalogue = JSON.parse(forward);
  assert.deepEqual(
    catalogue.stories.map((story) => story.id),
    ['alice-new', 'middle', 'lion-new'],
  );
  assert.equal(new Set(catalogue.stories.map((story) => story.id)).size, 3);
});

test('explicit picture-book illustration sets require one valid picture on every page', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'unicorn-picture-sets-'));
  try {
    addStory(root, 'picture-book', 'Picture Book');
    const dir = path.join(root, 'public', 'stories', 'picture-book');
    const manifestPath = path.join(dir, 'book.json');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    manifest.readingMode = 'paged-picture-book';
    writeFileSync(path.join(dir, 'chapters', 'two.md'), '<!-- block:next -->\nSecond page.\n');
    manifest.chapters.push({ id: 'two', title: 'Next', path: 'chapters/two.md' });
    mkdirSync(path.join(dir, 'illustrations'));
    writeFileSync(path.join(dir, 'illustrations', 'fixture.webp'), 'fixture asset');
    const illustration = (blockId) => ({
      id: 'image',
      blockId,
      path: 'illustrations/fixture.webp',
      alt: 'A fixture illustration.',
      placement: 'full-width',
      width: 40,
      height: 40,
    });
    manifest.illustrationSets = [
      {
        id: 'modern',
        label: 'Modern',
        chapters: [
          { chapterId: 'one', illustrations: [illustration('opening')] },
          { chapterId: 'two', illustrations: [illustration('next')] },
        ],
      },
    ];
    manifest.defaultIllustrationSetId = 'modern';
    const saveAndGenerate = () => {
      writeFileSync(manifestPath, JSON.stringify(manifest));
      return execFileSync(process.execPath, [generator], { cwd: root, stdio: 'pipe' });
    };
    assert.doesNotThrow(saveAndGenerate);
    manifest.illustrationSets[0].chapters[1].illustrations[0].blockId = 'wrong-block';
    assert.throws(saveAndGenerate, /unknown block id "wrong-block"/);
    manifest.illustrationSets[0].chapters.pop();
    assert.throws(saveAndGenerate, /picture-book set must cover every page/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
