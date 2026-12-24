import { describe, expect, it } from 'vitest';
import { isPagesPreviewHost } from './pagesPreviewHost';

describe('Pages preview-only fixture boundary', () => {
  it.each([
    '69a6c44d.everhorn.pages.dev',
    'e32f66e0.unicorn-valley.pages.dev',
    'agent-world-preview.everhorn.pages.dev',
    'agent-world-preview.unicorn-valley.pages.dev',
  ])('accepts the verified projects’ preview aliases: %s', (host) => {
    expect(isPagesPreviewHost(host)).toBe(true);
  });

  it.each([
    'everhorn.pages.dev',
    'unicorn-valley.pages.dev',
    'other.pages.dev',
    '69a6c44d.other.pages.dev',
    '69a6c44d.everhorn.pages.dev.example.com',
    'evil-everhorn.pages.dev',
    '69a6c44d.evil-everhorn.pages.dev',
    'nested.69a6c44d.everhorn.pages.dev',
    'localhost',
    '127.0.0.1',
    '',
  ])('does not activate gated fixtures for %s', (host) => {
    expect(isPagesPreviewHost(host)).toBe(false);
  });
});
