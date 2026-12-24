import { appendFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const SHA = /^[a-f0-9]{40}$/;
const DEFAULT_PROJECT = 'unicorn-valley';
const PROJECT = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const APP = 'cloudflare-workers-and-pages';

function validateProject(project) {
  if (typeof project !== 'string' || !PROJECT.test(project)) {
    throw new Error('Expected a Cloudflare Pages project name');
  }
  return project;
}

function normaliseUrl(url, project) {
  validateProject(project);
  const match =
    typeof url === 'string' && url.match(/^https:\/\/[a-f0-9]{8}\.([a-z0-9-]+)\.pages\.dev\/?$/);
  if (!match || match[1] !== project) {
    throw new Error('Expected an immutable URL for the selected Cloudflare Pages project');
  }
  return url.replace(/\/$/, '') + '/';
}

function summaryPreview(check) {
  return (check.output?.summary ?? '').match(
    /<strong>Preview URL:<\/strong>\s*<\/td>\s*<td>\s*<a href=['"]([^'"]+)['"]/,
  )?.[1];
}

// The app may emit a generic legacy check or a project-qualified check.
// Establish project identity before choosing the newest retry.
function checkProject(check) {
  const name = check.name.match(/^Cloudflare Pages: ([a-z0-9-]+)$/)?.[1];
  const preview = summaryPreview(check)?.match(
    /^https:\/\/[a-f0-9]{8}\.([a-z0-9-]+)\.pages\.dev\/?$/,
  )?.[1];
  let details;
  if (check.details_url) {
    try {
      const url = new URL(check.details_url);
      if (url.origin === 'https://dash.cloudflare.com') {
        const path = url.searchParams.get('to') ?? url.pathname;
        details = path.match(/^\/[a-f0-9]+\/pages\/view\/([a-z0-9-]+)(?:\/|$)/)?.[1];
      }
    } catch {
      // A missing/unparseable details URL cannot establish project identity.
    }
  }
  const identities = new Set([name, preview, details].filter(Boolean));
  if (identities.size > 1) throw new Error('Cloudflare check project mismatch');
  return identities.values().next().value;
}

export function resolveDeployment(checks, sha, manualUrl, project = DEFAULT_PROJECT) {
  validateProject(project);
  if (!SHA.test(sha)) throw new Error('Expected the full candidate commit SHA');
  if (!Array.isArray(checks)) throw new Error('Missing check-run inventory');
  const requestedUrl = manualUrl === undefined ? undefined : normaliseUrl(manualUrl, project);
  const check = checks
    .filter(
      (item) =>
        (item.name === 'Cloudflare Pages' || /^Cloudflare Pages: [a-z0-9-]+$/.test(item.name)) &&
        item.app?.slug === APP &&
        item.head_sha === sha &&
        Number.isSafeInteger(item.id),
    )
    .filter((item) => {
      const actual = checkProject(item);
      // An unassigned legacy check could be a newer retry for this project;
      // don't silently accept an older successful check over it.
      return actual === undefined || actual === project;
    })
    .sort((a, b) => b.id - a.id)[0];
  if (!check || check.status !== 'completed') return null;
  if (check.conclusion !== 'success') throw new Error('Cloudflare deployment did not succeed');
  const summary = check.output?.summary ?? '';
  const commit = summary.match(
    /<strong>Latest commit:<\/strong>\s*<\/td>\s*<td>\s*<code>([a-f0-9]{7,40})<\/code>/,
  )?.[1];
  if (!commit || !sha.startsWith(commit)) throw new Error('Cloudflare summary commit mismatch');
  const url = normaliseUrl(summaryPreview(check), project);
  if (requestedUrl !== undefined && requestedUrl !== url) {
    throw new Error('Manual deployment URL does not match the candidate Cloudflare check');
  }
  return { sha, url, checkId: check.id };
}

export async function waitForDeployment({
  sha,
  manualUrl,
  project = DEFAULT_PROJECT,
  fetchChecks,
  pause,
  attempts = 40,
}) {
  validateProject(project);
  if (!SHA.test(sha)) throw new Error('Expected the full candidate commit SHA');
  if (manualUrl !== undefined) normaliseUrl(manualUrl, project);
  for (let attempt = 0; attempt < attempts; attempt++) {
    const candidate = resolveDeployment(await fetchChecks(sha), sha, manualUrl, project);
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
  const project = validateProject(process.env.PAGES_PROJECT || DEFAULT_PROJECT);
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
    project,
    fetchChecks: async (head) => {
      const checks = [];
      const ids = new Set();
      let expected;
      for (let page = 1; page <= 10; page++) {
        const response = await fetch(
          `https://api.github.com/repos/${repo}/commits/${head}/check-runs?filter=all&per_page=100&page=${page}`,
          {
            headers: {
              Accept: 'application/vnd.github+json',
              Authorization: 'Bearer ' + token,
              'X-GitHub-Api-Version': '2022-11-28',
            },
            signal: AbortSignal.timeout(10_000),
          },
        );
        if (!response.ok)
          throw new Error('Cloudflare check lookup failed: HTTP ' + response.status);
        const result = await response.json();
        if (!Number.isInteger(result.total_count) || !Array.isArray(result.check_runs)) {
          throw new Error('Incomplete Cloudflare check-run inventory');
        }
        expected ??= result.total_count;
        if (result.total_count !== expected) return []; // inventory changed; poll again
        for (const check of result.check_runs) {
          if (ids.has(check.id)) return [];
          ids.add(check.id);
          checks.push(check);
        }
        if (checks.length === expected) return checks;
        if (!result.check_runs.length || checks.length > expected) return [];
      }
      throw new Error('Incomplete Cloudflare check-run inventory');
    },
    pause: () => delay(15_000),
  });
  appendFileSync(
    output,
    `sha=${candidate.sha}\nurl=${candidate.url}\ncheck_id=${candidate.checkId}\nproject=${project}\n`,
  );
  const evidence = `Candidate ${candidate.sha}\nPages project ${project}\nImmutable URL ${candidate.url}\nCloudflare check ${candidate.checkId}\n`;
  console.log(evidence);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, evidence);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error('Deployment smoke resolution failed: ' + error.message);
    process.exitCode = 1;
  });
}
