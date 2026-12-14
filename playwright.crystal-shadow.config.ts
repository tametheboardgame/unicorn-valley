import { defineConfig } from '@playwright/test';
import base from './playwright.config';

const suites = ['**/h6.9c-crystalarium-full-game.spec.ts', '**/mg-wp3-resonance-garden.spec.ts'];
const group = process.env.CRYSTAL_GROUP;
if (group !== 'board' && group !== 'ordinary') throw new Error('Specify a shadow group');
if (base.testIgnore || base.testMatch) throw new Error('Review upstream file selectors');
export default defineConfig(
  base,
  group === 'board' ? { testMatch: suites } : { testIgnore: suites },
);
