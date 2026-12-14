import { defineConfig } from '@playwright/test';
import base from './playwright.config';
export default defineConfig(base, {
  testDir: './tests/experiments',
  testMatch: '**/board-entry.spec.ts',
  outputDir: 'playtest-artifacts/board-entry',
  reporter: 'list',
});
