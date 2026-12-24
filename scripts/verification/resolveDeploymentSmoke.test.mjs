import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveDeployment, waitForDeployment } from './resolveDeploymentSmoke.mjs';

const sha = 'dcc0f1eadb0d4a6c89634b1969b1e012efb1937a';
const url = 'https://de3e7092.unicorn-valley.pages.dev/';
const summary = (preview = url, commit = sha.slice(0, 7)) =>
  `<table><tr><td><strong>Latest commit:</strong> </td><td>\n<code>${commit}</code>\n</td></tr>\n` +
  `<tr><td><strong>Preview URL:</strong></td><td>\n<a href='${preview}'>${preview}</a>\n</td></tr>\n` +
  "<tr><td><strong>Branch Preview URL:</strong></td><td><a href='https://branch.unicorn-valley.pages.dev'>Branch</a></td></tr></table>";
const check = (values = {}) => ({
  id: 12,
  name: 'Cloudflare Pages',
  app: { slug: 'cloudflare-workers-and-pages' },
  head_sha: sha,
  status: 'completed',
  conclusion: 'success',
  output: { summary: summary(url.slice(0, -1)) },
  ...values,
});

test('resolves only the immutable preview for the exact successful Cloudflare check', () => {
  assert.deepEqual(resolveDeployment([check()], sha), { sha, url, checkId: 12 });
  assert.deepEqual(resolveDeployment([check()], sha, url), { sha, url, checkId: 12 });
  assert.equal(resolveDeployment([check({ head_sha: 'a'.repeat(40) })], sha), null);
  assert.equal(resolveDeployment([check({ app: { slug: 'github-actions' } })], sha), null);
  assert.equal(resolveDeployment([check({ name: 'Preview' })], sha), null);
});

test('waits for the newest check instead of using an older successful deployment', () => {
  assert.equal(
    resolveDeployment([check(), check({ id: 13, status: 'in_progress', conclusion: null })], sha),
    null,
  );
  assert.throws(
    () => resolveDeployment([check(), check({ id: 13, conclusion: 'failure' })], sha),
    /did not succeed/,
  );
});

test('rejects mutable aliases, external URLs, mismatched commits and manual URLs', () => {
  for (const invalid of [
    'https://unicorn-valley.pages.dev/',
    'https://agent-branch.unicorn-valley.pages.dev/',
    'https://de3e7092.unicorn-valley.pages.dev.evil.example/',
    'https://de3e7092.unicorn-valley.pages.dev/?x=y',
    'http://de3e7092.unicorn-valley.pages.dev/',
  ]) {
    assert.throws(
      () => resolveDeployment([check({ output: { summary: summary(invalid) } })], sha),
      /immutable/,
    );
  }
  assert.throws(
    () => resolveDeployment([check({ output: { summary: summary(url, '1234567') } })], sha),
    /commit mismatch/,
  );
  assert.throws(() => resolveDeployment([check()], sha.slice(0, 7)), /full candidate/);
  assert.throws(
    () => resolveDeployment([check()], sha, 'https://aabbccdd.unicorn-valley.pages.dev/'),
    /does not match/,
  );
  assert.throws(() => resolveDeployment([check({ output: {} })], sha), /commit mismatch/);
});

test('bounded polling stops when the deployment succeeds and fails if it never appears', async () => {
  let calls = 0;
  let pauses = 0;
  const pause = async () => {
    pauses++;
  };
  const candidate = await waitForDeployment({
    sha,
    fetchChecks: async () => (++calls === 1 ? [] : [check()]),
    pause,
    attempts: 3,
  });
  assert.deepEqual(candidate, { sha, url, checkId: 12 });
  assert.equal(calls, 2);
  assert.equal(pauses, 1);
  await assert.rejects(
    waitForDeployment({ sha, fetchChecks: async () => [], pause, attempts: 2 }),
    /Timed out/,
  );
});

const newUrl = 'https://ab12cd34.everhorn.pages.dev/';
const newCheck = (values = {}) =>
  check({
    id: 20,
    name: 'Cloudflare Pages: everhorn',
    output: { summary: summary(newUrl) },
    ...values,
  });

test('selects the expected project before ordering same-SHA checks, including generic names', () => {
  for (const newName of ['Cloudflare Pages', 'Cloudflare Pages: everhorn']) {
    for (const [oldId, newId] of [
      [12, 20],
      [20, 12],
    ]) {
      const old = check({ id: oldId, name: 'Cloudflare Pages: unicorn-valley' });
      const next = newCheck({ id: newId, name: newName });
      for (const checks of [
        [old, next],
        [next, old],
      ]) {
        assert.deepEqual(resolveDeployment(checks, sha), { sha, url, checkId: oldId });
        assert.deepEqual(resolveDeployment(checks, sha, undefined, 'everhorn'), {
          sha,
          url: newUrl,
          checkId: newId,
        });
      }
    }
  }
  assert.equal(resolveDeployment([check()], sha, undefined, 'everhorn'), null);
  assert.throws(() => resolveDeployment([check(), newCheck()], sha, url, 'everhorn'), /immutable/);
});

test('fails closed for a newer failed or pending retry of the selected project', () => {
  const failed = newCheck({ id: 21, conclusion: 'failure', output: {} });
  const pending = newCheck({ id: 21, status: 'in_progress', conclusion: null, output: {} });
  assert.equal(resolveDeployment([check(), newCheck(), pending], sha, undefined, 'everhorn'), null);
  assert.throws(
    () => resolveDeployment([check(), newCheck(), failed], sha, undefined, 'everhorn'),
    /did not succeed/,
  );
  assert.deepEqual(resolveDeployment([check(), failed], sha), { sha, url, checkId: 12 });
  const genericPending = check({
    id: 22,
    status: 'in_progress',
    conclusion: null,
    output: {},
    details_url: 'https://dash.cloudflare.com/?to=/abc123/pages/view/everhorn/deployment',
  });
  assert.equal(
    resolveDeployment([check(), newCheck(), genericPending], sha, undefined, 'everhorn'),
    null,
  );
  assert.deepEqual(resolveDeployment([check(), genericPending], sha), { sha, url, checkId: 12 });
  const ambiguous = check({ id: 23, output: {}, status: 'in_progress', conclusion: null });
  assert.equal(resolveDeployment([check(), ambiguous], sha), null);
});

test('rejects conflicting project evidence, wrong hosts and mutable aliases', () => {
  assert.throws(
    () =>
      resolveDeployment(
        [newCheck({ output: { summary: summary(url) } })],
        sha,
        undefined,
        'everhorn',
      ),
    /project mismatch/,
  );
  assert.throws(
    () =>
      resolveDeployment(
        [
          newCheck({
            details_url:
              'https://dash.cloudflare.com/?to=/abc123/pages/view/unicorn-valley/deployment',
          }),
        ],
        sha,
        undefined,
        'everhorn',
      ),
    /project mismatch/,
  );
  for (const invalid of [
    'https://everhorn.pages.dev/',
    'https://branch.everhorn.pages.dev/',
    'https://ab12cd34.everhorn.pages.dev.example/',
    'https://ab12cd34.everhorn.pages.dev/?x=1',
  ]) {
    assert.throws(
      () =>
        resolveDeployment(
          [newCheck({ output: { summary: summary(invalid) } })],
          sha,
          undefined,
          'everhorn',
        ),
      /immutable/,
    );
  }
  assert.throws(
    () => resolveDeployment([newCheck()], sha, 'https://11223344.everhorn.pages.dev/', 'everhorn'),
    /does not match/,
  );
});

test('waitForDeployment keeps the project selection while waiting', async () => {
  let calls = 0;
  const candidate = await waitForDeployment({
    sha,
    project: 'everhorn',
    fetchChecks: async () => (++calls === 1 ? [check()] : [check(), newCheck()]),
    pause: async () => {},
    attempts: 2,
  });
  assert.deepEqual(candidate, { sha, url: newUrl, checkId: 20 });
  assert.equal(calls, 2);
});
