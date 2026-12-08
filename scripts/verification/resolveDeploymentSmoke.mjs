import { appendFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const SHA = /^[a-f0-9]{40}$/;
const IMMUTABLE_URL = /^https:\/\/[a-f0-9]{8}\.unicorn-valley\.pages\.dev\/?$/;
const APP = 'cloudflare-workers-and-pages';

function normaliseUrl(url) {
  if (typeof url !== 'string' || !IMMUTABLE_URL.test(url)) {
    throw new Error('Expected an immutable Unicorn Valley Pages deployment URL');
  }
  return url.replace(/\/$/, '') + '/';
}

export function resolveDeployment(checks, sha, manualUrl) {
  if (!SHA.test(sha)) throw new Error('Expected the full candidate commit SHA');
  if (!Array.isArray(checks)) throw new Error('Missing check-run inventory');
  const requestedUrl = manualUrl === undefined ? undefined : normaliseUrl(manualUrl);
  const check = checks
    .filter(
      (item) =>
        item.name === 'Cloudflare Pages' &&
        item.app?.slug === APP &&
        item.head_sha === sha &&
        Number.isSafeInteger(item.id),
    )
    .sort((a, b) => b.id - a.id)[0];
  if (!check || check.status !== 'completed') return null;
  if (check.conclusion !== 'success') throw new Error('Cloudflare deployment did not succeed');
  const summary = check.output?.summary ?? '';
  const commit = summary.match(
    /<strong>Latest commit:<\/strong>\s*<\/td>\s*<td>\s*<code>([a-f0-9]{7,40})<\/code>/,
  )?.[1];
  if (!commit || !sha.startsWith(commit)) throw new Error('Cloudflare summary commit mismatch');
  const preview = summary.match(
    /<strong>Preview URL:<\/strong>\s*<\/td>\s*<td>\s*<a href=['"]([^'"]+)['"]/,
  )?.[1];
  const url = normaliseUrl(preview);
  if (requestedUrl !== undefined && requestedUrl !== url) {
    throw new Error('Manual deployment URL does not match the candidate Cloudflare check');
  }
  return { sha, url, checkId: check.id };
}

export async function waitForDeployment({ sha, manualUrl, fetchChecks, pause, attempts = 40 }) {
  if (!SHA.test(sha)) throw new Error('Expected the full candidate commit SHA');
  if (manualUrl !== undefined) normaliseUrl(manualUrl);
  for (let attempt = 0; attempt < attempts; attempt++) {
    const candidate = resolveDeployment(await fetchChecks(sha), sha, manualUrl);
    if (candidate) return candidate;
    if (attempt + 1 < attempts) await pause();
  }
  throw new Error('Timed out waiting for the exact candidate Cloudflare deployment');
}

async function main() {
  const repo = process.env.GITHUB_REPOSITORY ?? '';
  const token = process.env.GITHUB_TOKEN;
  const output = process.env.GITHUB_OUTPUT;
  const sha = process.env.CANDIDATE_SHA ?? '';
  const manualUrl =
    process.env.GITHUB_EVENT_NAME === 'workflow_dispatch'
      ? process.env.MANUAL_DEPLOYMENT_URL
      : undefined;
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !token || !output) {
    throw new Error('Missing GitHub repository, token or workflow output');
  }
  if (process.env.GITHUB_EVENT_NAME === 'workflow_dispatch' && !manualUrl) {
    throw new Error('Manual dispatch requires a deployment URL');
  }
  const candidate = await waitForDeployment({
    sha,
    manualUrl,
    fetchChecks: async (head) => {
      const response = await fetch(
        `https://api.github.com/repos/${repo}/commits/${head}/check-runs?check_name=Cloudflare%20Pages&filter=latest&per_page=100`,
        {
          headers: {
            Accept: 'application/vnd.github+json',
            Authorization: 'Bearer ' + token,
            'X-GitHub-Api-Version': '2022-11-28',
          },
          signal: AbortSignal.timeout(10_000),
        },
      );
      if (!response.ok) throw new Error('Cloudflare check lookup failed: HTTP ' + response.status);
      const result = await response.json();
      if (!Number.isInteger(result.total_count) || result.total_count > 100) {
        throw new Error('Incomplete Cloudflare check-run inventory');
      }
      return result.check_runs;
    },
    pause: () => delay(15_000),
  });
  appendFileSync(
    output,
    `sha=${candidate.sha}\nurl=${candidate.url}\ncheck_id=${candidate.checkId}\n`,
  );
  const evidence = `Candidate ${candidate.sha}\nImmutable URL ${candidate.url}\nCloudflare check ${candidate.checkId}\n`;
  console.log(evidence);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, evidence);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error('Deployment smoke resolution failed: ' + error.message);
    process.exitCode = 1;
  });
}
