// The unlock override belongs to the separate Crystal Raceway playtest branch.
const location = globalThis.location;

export const crystalRacewayPlaytest = Boolean(
  location &&
    (location.hostname === '127.0.0.1' ||
      location.hostname.endsWith('.unicorn-valley.pages.dev')) &&
    new URLSearchParams(location.search).get('crystal-playtest') === '1',
);

export const crystalRacewayPlaytestUnlock = {
  unlocked: true,
  clue: 'Open for the Crystal Raceway playtest.',
} as const;
