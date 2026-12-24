// Only the two verified Pages projects may run the gated preview fixtures.
// Both production roots intentionally fail this test. Branch and immutable
// preview aliases have exactly one label before the project name.
export function isPagesPreviewHost(hostname: string): boolean {
  return /^[a-z0-9-]+\.(?:unicorn-valley|everhorn)\.pages\.dev$/.test(hostname);
}
