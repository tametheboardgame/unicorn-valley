import type { ItemDefinition } from './contentTypes';

const TIERS = [
  { name: 'Everyday', tickets: 25, styles: ['Pin', 'Sticker', 'Badge', 'Patch', 'Button'] },
  { name: 'Special', tickets: 100, styles: ['Charm', 'Keyring', 'Ribbon', 'Bookmark', 'Mirror'] },
  { name: 'Rare', tickets: 350, styles: ['Plush', 'Glass Figure', 'Puzzle', 'Music Box', 'Kite'] },
  {
    name: 'Showcase',
    tickets: 1_000,
    styles: ['Snow Globe', 'Clock', 'Diorama', 'Lamp', 'Trophy'],
  },
] as const;

const THEMES = [
  ['Moon Shell', '🐚'],
  ['Pier Lantern', '🏮'],
  ['Sea Pony', '🦄'],
  ['Cloud Fox', '🦊'],
  ['Glow Jelly', '🪼'],
  ['Golden Seahorse', '🌊'],
  ['Rainbow Ray', '🌈'],
  ['Coral Cat', '🐈'],
  ['Star Dolphin', '🐬'],
  ['Cove Crab', '🦀'],
  ['Tide Turtle', '🐢'],
  ['Pearl Otter', '🦦'],
  ['Dusk Moth', '🦋'],
  ['Comet Gull', '⭐'],
  ['Sand Dragon', '🐉'],
] as const;

export interface ArcadePrize extends ItemDefinition {
  icon: string;
  tier: (typeof TIERS)[number]['name'];
  tickets: number;
}

const prizeTiers = TIERS.map(({ name: tier, tickets, styles }) =>
  THEMES.flatMap(([theme, icon]) =>
    styles.map((style): ArcadePrize => {
      const name = `${theme} ${style}`;
      const key = name.toLowerCase().replaceAll(' ', '-');
      const classic = key === 'moon-shell-pin' || key === 'pier-lantern-charm';
      return {
        id: `item:${classic ? '' : 'arcade-'}${key}`,
        name,
        description: `Starlight Arcade · ${tier} keepsake`,
        category: 'collectable',
        icon,
        tier,
        tickets,
      };
    }),
  ),
);

export const STARLIGHT_ARCADE_PRIZES = prizeTiers.flat();

const dailyTiers = prizeTiers.map((prizes, tierIndex) => {
  const fixedShuffle = [...prizes];
  let state = (tierIndex + 1) * 0x9e37;
  for (let index = fixedShuffle.length - 1; index > 0; index--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const swap = Math.floor((state / 0x100000000) * (index + 1));
    [fixedShuffle[index], fixedShuffle[swap]] = [fixedShuffle[swap], fixedShuffle[index]];
  }
  return fixedShuffle;
});

export function getDailyArcadePrizes(date = new Date()): readonly ArcadePrize[] {
  // Use the local calendar date rather than elapsed hours across a daylight saving change.
  const day = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000,
  );
  return dailyTiers.map(
    (prizes) => prizes[((day % prizes.length) + prizes.length) % prizes.length],
  );
}
