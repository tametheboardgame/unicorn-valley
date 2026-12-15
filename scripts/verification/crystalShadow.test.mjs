import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validate } from './crystalShadow.mjs';

const files = [
  'r6-wp6.10-mobile-portrait',
  'r6-wp6.18a-mobile-creator-action',
  'r6-wp6.18a-mobile-creator-action',
  'world',
  'race',
  'games',
  'h6.9c-crystalarium-full-game',
  'mg-wp3-resonance-garden',
];
const titles = [
  'portrait touch layout pins the game high and moves concept controls below gameplay',
  'portrait creator uses large grouped controls without changing creator save behaviour',
  'portrait exploration presents Talk to Pip as a large explicit action button',
];
function fixture() {
  const tests = files.map((file, i) => ({
    file: 'tests/play/' + file + '.spec.ts',
    project: '',
    line: i + 1,
    column: 1,
    titlePath: [titles[i] ?? file],
    status: i < 3 ? 'skipped' : 'expected',
    attempts: [{ status: i < 3 ? 'skipped' : 'passed' }],
  }));
  const cases = tests.map((entry) => ({
    ...entry,
    identity: JSON.stringify([
      entry.file,
      entry.project,
      entry.line,
      entry.column,
      entry.titlePath,
    ]),
  }));
  const provenance = { sourceSha: 'a'.repeat(40), headSha: 'a'.repeat(40), runId: '32' };
  const parts = cases.slice(0, 7).map((_, i) => ({
    mode: 'execution',
    provenance: { ...provenance, shard: i + 1 + '/7' },
    tests: cases.slice(i, i === 6 ? 8 : i + 1),
    summary: {
      tests: i === 6 ? 2 : 1,
      expected: i < 3 ? 0 : i === 6 ? 2 : 1,
      unexpected: 0,
      flaky: 0,
      skipped: i < 3 ? 1 : 0,
    },
  }));
  const manifest = {
    mode: 'discovery',
    provenance: { ...provenance, shard: 'all/6' },
    tests: structuredClone(cases).map((entry) => ({
      ...entry,
      status: 'discovered',
      attempts: [],
    })),
  };
  return [manifest, parts];
}
test('only complete isolated evidence with audited skips passes', () => {
  assert.equal(validate(...fixture()).recorded, 8);
  for (const damage of [
    (p) => p.pop(),
    (p) => (p[0].provenance.sourceSha = 'b'.repeat(40)),
    (p) => (p[1].provenance.runId = '31'),
    (p) => (p[4].tests[0].identity = p[3].tests[0].identity),
    (p) => (p[5].tests[0].attempts[0].status = 'failed'),
    (p) => (p[0].tests[0].titlePath = ['different']),
    (p) => p[6].tests[0].attempts.push({ status: 'passed' }),
    (p) => {
      [p[4].tests[0], p[6].tests[0]] = [p[6].tests[0], p[4].tests[0]];
    },
  ]) {
    const [manifest, parts] = fixture();
    damage(parts);
    assert.throws(() => validate(manifest, parts));
  }
});

test('each downloaded report must describe its own slot and discovered test location', () => {
  for (const damage of [
    (p) => (p[1].provenance.shard = '01/7'),
    (p) => {
      [p[3], p[4]] = [p[4], p[3]];
    },
    (p) => {
      p[0].tests[0].line++;
    },
    (p) => (p[6].tests[0].file = p[6].tests[1].file),
    (p) => {
      const ordinary = p[3].tests[0];
      const board = p[6].tests[0];
      [ordinary.identity, board.identity] = [board.identity, ordinary.identity];
    },
  ]) {
    const [manifest, parts] = fixture();
    damage(parts);
    assert.throws(() => validate(manifest, parts));
  }
});

test('execution reports and inconsistent discovery cannot replace the independent inventory', () => {
  const [manifest, parts] = fixture();
  assert.throws(() => validate({ ...manifest, mode: 'execution' }, parts));
  manifest.tests[0].titlePath = ['stale'];
  assert.throws(() => validate(manifest, parts));
});
