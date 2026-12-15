import { describe, expect, it } from 'vitest';
import { formatShimmers } from './formatShimmers';

const sources = import.meta.glob<string>(['../../**/*.ts', '!../../**/*.test.ts'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

// Restrict the old alias check to monetary contexts. Trail counts, visual effects,
// recipe sparkle spoons and stable save IDs are deliberately separate.
function bypass(line: string): boolean {
  return (
    /(?:\d+|\$\{[^}]+\})\s+(?:more )?Shimmers?\b/i.test(line) ||
    /(?:your sparkles:|sparkle balance|(?:\d+|one|\$\{[^}]*(?:price|fare|cost|balance)[^}]*\})\s+sparkles?\b(?! spoon))/i.test(
      line,
    ) ||
    /\$\{(?:[\w.]+\.)?(?:getBalance\(\)|balance|price|shortfall|ARCADE_ROUND_PRICE|golfPrice|STARLIGHT_FERRY_ADVANCE_FARE|MAPLE_REPEAT_BAKE_COST)\}/.test(
      line,
    )
  );
}

describe('Player-facing Shimmer currency', () => {
  it('agrees with the amount, including shortfalls', () => {
    expect([0, 1, 2].map((value) => formatShimmers(value))).toEqual([
      '0 Shimmers',
      '1 Shimmer',
      '2 Shimmers',
    ]);
    expect(formatShimmers(1, 'more')).toBe('1 more Shimmer');
    expect(formatShimmers(7, 'more')).toBe('7 more Shimmers');
  });
  it('detects old names and formatter bypasses without renaming effects or tickets', () => {
    for (const bad of [
      'Pay 1 sparkle',
      'Your sparkles: 4',
      '${cost} sparkles',
      '${n} Shimmer',
      '${balance} ✨',
      'Buy for ${stock.price}',
      '2 Shimmers',
    ])
      expect(bypass(bad), bad).toBe(true);
    for (const good of [
      'arcade tickets',
      'sparkles in the sky',
      '1 sparkle spoon',
      'item:rainbow-run-sparkle',
      '${formatShimmers(balance)}',
    ])
      expect(bypass(good), good).toBe(false);
  });
  it('checks game and content sources in the normal unit gate', () => {
    expect(Object.keys(sources).some((path) => path.endsWith('/ShopScene.ts'))).toBe(true);
    const violations = Object.entries(sources).flatMap(([path, source]) =>
      source
        .split('\n')
        .flatMap((line, i) => (bypass(line) ? [`${path}:${i + 1} ${line.trim()}`] : [])),
    );
    expect(violations).toEqual([]);
  });
});
