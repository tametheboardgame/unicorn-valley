import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { normalisePlaywrightReport, reconcilePlaywrightEvidence } from './playwrightEvidence.mjs';

const slots = [1, 2, 3, 4, 5, 6, 7];
const provenance = (shard) => ({
  sourceSha: process.env.GITHUB_SHA,
  headSha: process.env.GITHUB_SHA,
  runId: process.env.GITHUB_RUN_ID,
  shard,
});
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const save = (path, value) => writeFileSync(path, JSON.stringify(value));
const boardFiles = [
  'tests/play/h6.9c-crystalarium-full-game.spec.ts',
  'tests/play/mg-wp3-resonance-garden.spec.ts',
];
const mobile = [
  [
    'r6-wp6.10-mobile-portrait.spec.ts',
    'portrait touch layout pins the game high and moves concept controls below gameplay',
  ],
  [
    'r6-wp6.18a-mobile-creator-action.spec.ts',
    'portrait creator uses large grouped controls without changing creator save behaviour',
  ],
  [
    'r6-wp6.18a-mobile-creator-action.spec.ts',
    'portrait exploration presents Talk to Pip as a large explicit action button',
  ],
];
// Reconciliation accounts for the identity strings. Bind the fields used
// for routing and skip approval to that same identity before trusting them.
function checkLocation({ identity, file, project, line, column, titlePath }) {
  assert.equal(
    identity,
    JSON.stringify([file, project, line, column, titlePath]),
    'Inconsistent test location',
  );
}

export function validate(manifest, parts) {
  assert.equal(manifest.mode, 'discovery');
  assert.equal(manifest.provenance.shard, 'all/6');
  for (const entry of manifest.tests) {
    assert.equal(entry.status, 'discovered');
    checkLocation(entry);
  }
  const summary = reconcilePlaywrightEvidence(manifest, parts);
  assert.equal(summary.shards, 7);
  const skipped = [];
  const board = new Set();
  for (const [index, part] of parts.entries()) {
    // compare reads the files in slot order, regardless of job finish time.
    assert.equal(part.provenance.shard, slots[index] + '/7', 'Wrong report for shadow slot');
    for (const test of part.tests) {
      checkLocation(test);
      assert.equal(boardFiles.includes(test.file), part.provenance.shard === '7/7', test.identity);
      if (boardFiles.includes(test.file)) board.add(test.file);
      if (test.status === 'skipped') {
        skipped.push([test.file.slice('tests/play/'.length), test.titlePath.at(-1)]);
        assert.deepEqual(
          test.attempts.map((a) => a.status),
          ['skipped'],
        );
      } else
        assert.deepEqual(
          test.attempts.map((a) => a.status),
          ['passed'],
          test.identity,
        );
    }
  }
  assert.equal(board.size, 2);
  assert.deepEqual(skipped.sort(), [...mobile].sort());
  return summary;
}

function run(slot, list) {
  const args = ['playwright', 'test'];
  if (slot) args.push('--config=playwright.crystal-shadow.config.ts');
  if (slot && slot !== 7) args.push('--shard=' + slot + '/6');
  if (list) args.push('--list', '--reporter=json');
  const result = execFileSync('npx', args, {
    env: { ...process.env, CRYSTAL_GROUP: slot === 7 ? 'board' : 'ordinary' },
    stdio: list ? ['ignore', 'pipe', 'inherit'] : 'inherit',
    maxBuffer: 32 * 1024 * 1024,
  });
  if (list)
    return normalisePlaywrightReport(JSON.parse(result), provenance(slot ? slot + '/7' : 'all/6'), {
      discovery: true,
    });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const command = process.argv[2];
  if (command === 'discover') {
    const manifest = run(0, true);
    save('manifest.json', manifest);
    console.log('Unfiltered protected inventory', manifest.summary);
  } else if (command === 'compare') {
    const manifest = read('manifest.json');
    assert.deepEqual(manifest.provenance, provenance('all/6'));
    const parts = slots.map((i) => read('reports/slot-' + i + '.json'));
    console.log(
      validate(manifest, parts),
      parts.map((p) => p.summary),
    );
  } else {
    const i = Number(command);
    assert(slots.includes(i));
    if (process.argv[3] === 'list') save('list-' + i + '.json', run(i, true));
    else {
      run(i, false);
      const report = read('playtest-artifacts/playwright-results.json');
      assert.equal(report.errors.length, 0);
      save('slot-' + i + '.json', normalisePlaywrightReport(report, provenance(i + '/7')));
    }
  }
}
