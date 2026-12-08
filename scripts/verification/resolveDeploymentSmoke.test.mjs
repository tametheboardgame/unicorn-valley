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
