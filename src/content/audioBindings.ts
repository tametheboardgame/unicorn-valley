import type { VerticalSliceSfx } from '../game/audio/VerticalSliceAudio';
import { AUDIO_CATALOGUE, type AudioCatalogueEntry } from '../generated/audioCatalogue';

export const MUSIC_CONTEXT_IDS = [
  'title-creator',
  'glade-cottage',
  'village-interiors',
  'meadow',
  'brook-grotto',
  'grotto',
  'arcade',
  'championship',
  'woods-nook-grove',
  'beach',
  'race',
] as const;

export type MusicContextId = (typeof MUSIC_CONTEXT_IDS)[number];
export const RACE_MUSIC_ACTIVE = 'race-music-active';

export interface MusicContextBinding {
  themeTrackId: string | null;
  playlistTrackIds: readonly string[];
}

export const MUSIC_BINDINGS: Readonly<Record<MusicContextId, MusicContextBinding>> = {
  'title-creator': {
    themeTrackId: 'music:title/01-the-four-note-path',
    playlistTrackIds: [],
  },
  'glade-cottage': {
    themeTrackId: 'music:moonflower-glade/02-morning-by-the-stream',
    playlistTrackIds: ['music:moonflower-glade/03-moonlit-garden-whispers'],
  },
  'village-interiors': {
    themeTrackId: 'music:sunbeam-village/04-bustling-village-square',
    playlistTrackIds: [
      'music:sunbeam-village/05-sweet-pastry-song',
      'music:sunbeam-village/06-the-illustrated-map',
    ],
  },
  meadow: {
    themeTrackId: 'music:rainbow-meadow/07-meadow-under-the-blue-sky',
    playlistTrackIds: [],
  },
  'brook-grotto': {
    themeTrackId: 'music:crystal-brook/09-crystal-currents',
    playlistTrackIds: ['music:crystal-grotto/10-echoes-of-the-crystal-cave'],
  },
  grotto: {
    themeTrackId: 'music:crystal-grotto/10-echoes-of-the-crystal-cave',
    playlistTrackIds: ['music:crystal-brook/09-crystal-currents'],
  },
  arcade: {
    themeTrackId: 'music:sunbeam-village/04-bustling-village-square',
    playlistTrackIds: ['music:sunbeam-village/05-sweet-pastry-song'],
  },
  championship: {
    themeTrackId: 'music:rainbow-meadow/07-meadow-under-the-blue-sky',
    playlistTrackIds: ['music:title/01-the-four-note-path'],
  },
  'woods-nook-grove': {
    themeTrackId: 'music:whispering-woods/11-whispering-woodpath',
    playlistTrackIds: ['music:whispering-woods/12-fireflies-in-the-ancient-woods'],
  },
  beach: { themeTrackId: 'music:starlight-beach/13-boardwalk-dash', playlistTrackIds: [] },
  race: {
    themeTrackId: 'music:rainbow-run/08-speedy-sprints',
    playlistTrackIds: [],
  },
};

export const SFX_BINDINGS: Partial<Record<VerticalSliceSfx, string>> = {
  ui: 'sfx:ui-soft-chime',
  'ui-back': 'sfx:ui/ui-back',
  discovery: 'sfx:discoveries/discovery',
  collect: 'sfx:pilot/collect',
  'pip-appears': 'sfx:pilot/pip-poof',
};

export const INTERACTION_SFX_BINDINGS: Readonly<Record<string, VerticalSliceSfx>> = {
  'interaction:display-stump': 'ui',
  'interaction:meadow-ribbon-board': 'ui',
  'interaction:village-life:fountain-splash': 'ui',
  'interaction:village-life:bench': 'ui',
  'world-interaction:r6-5:village-chime': 'ui',
  'world-interaction:r6-5:village-playground-slide': 'ui',
  'world-interaction:r6-5:village-playground-seesaw': 'ui',
  'world-interaction:r6-5:village-playground-climbing-frame': 'ui',
};

export const SCENE_MUSIC_CONTEXT: Readonly<Record<string, MusicContextId>> = {
  TitleScene: 'title-creator',
  UnicornCreatorScene: 'title-creator',
  JustGamesScene: 'title-creator',
  MoonflowerGladeScene: 'glade-cottage',
  MoonflowerPatchScene: 'glade-cottage',
  CottageInteriorScene: 'glade-cottage',
  CottageDecorateScene: 'glade-cottage',
  PipEggHatchScene: 'glade-cottage',
  SunbeamVillageScene: 'village-interiors',
  VillageInteriorScene: 'village-interiors',
  R6VillageInteriorScene: 'village-interiors',
  ShopScene: 'village-interiors',
  RainbowMeadowScene: 'meadow',
  WindmillLookoutScene: 'meadow',
  CrystalBrookScene: 'brook-grotto',
  CrystalGrottoScene: 'grotto',
  CrystalariumActivityScene: 'grotto',
  WhisperingWoodsScene: 'woods-nook-grove',
  WoodsCupEntryScene: 'woods-nook-grove',
  HollowTreeNookScene: 'woods-nook-grove',
  FireflyGroveScene: 'woods-nook-grove',
  FireflyLanternScene: 'woods-nook-grove',
  StarlightBeachScene: 'beach',
  BeachCupEntryScene: 'beach',
  CoralBeachcombingActivityScene: 'beach',
  StarlightArcadeScene: 'arcade',
  PearlPitchScene: 'arcade',
  StarlightReelsScene: 'arcade',
  CloudClawScene: 'arcade',
  PierPuckScene: 'arcade',
  TidepoolBilliardsScene: 'arcade',
  CritterCrossingScene: 'arcade',
  LanternDartsScene: 'arcade',
  MoonbeamGolfScene: 'arcade',
  MoonlightMazeScene: 'arcade',
  GrandFinalExpressScene: 'championship',
  GrandFinalVenueScene: 'championship',
  GrandFinalRoomScene: 'championship',
  MapleBakingActivityScene: 'village-interiors',
  ChessPlazaActivityScene: 'village-interiors',
  RainbowDiscActivityScene: 'meadow',
  PondLeapActivityScene: 'glade-cottage',
  RainbowRunEntryScene: 'meadow',
  CrystalCupEntryScene: 'brook-grotto',
  RaceScene: 'race',
  NovaTutorialRaceScene: 'race',
  RiderTrialScene: 'race',
};

/** Environment beds are scene-specific, never inferred from a music alias
 * (so outdoor birds/water cannot follow the player into a cottage). */
export const AMBIENCE_BINDINGS: Readonly<Record<string, string>> = {
  MoonflowerGladeScene: '/audio/ambience/glade/stream.mp3',
  MoonflowerPatchScene: '/audio/ambience/glade/stream.mp3',
};

export function resolveAmbiencePath(sceneKey: string): string | null {
  const path = AMBIENCE_BINDINGS[sceneKey];
  return path && /^\/audio\/ambience\/[a-z0-9/-]+\.mp3$/.test(path) ? path : null;
}

export function resolveMusicContext(sceneKey: string, raceActive = true): MusicContextId | null {
  const context = SCENE_MUSIC_CONTEXT[sceneKey] ?? null;
  return context === 'race' && !raceActive ? null : context;
}

export function resolveInteractionSfxCue(interactionId: string): VerticalSliceSfx | null {
  return INTERACTION_SFX_BINDINGS[interactionId] ?? null;
}

export function getAudioAsset(id: string | null | undefined): AudioCatalogueEntry | null {
  return id ? (AUDIO_CATALOGUE.find((entry) => entry.id === id) ?? null) : null;
}

export function resolveSfxAsset(kind: VerticalSliceSfx): AudioCatalogueEntry | null {
  const asset = getAudioAsset(SFX_BINDINGS[kind]);
  return asset?.id[0] === 's' ? asset : null;
}

export function resolveContextPlaylist(
  contextId: MusicContextId | null,
): readonly AudioCatalogueEntry[] {
  if (!contextId) return [];
  const binding = MUSIC_BINDINGS[contextId];
  const ids = binding.themeTrackId
    ? [binding.themeTrackId, ...binding.playlistTrackIds]
    : [...binding.playlistTrackIds];
  const tracks: AudioCatalogueEntry[] = [];
  for (const id of ids) {
    const asset = getAudioAsset(id);
    if (asset?.id[0] === 'm' && !tracks.includes(asset)) tracks.push(asset);
  }
  return tracks;
}

export function validateAudioBindings(): string[] {
  const errors: string[] = [];
  for (const contextId of MUSIC_CONTEXT_IDS) {
    const binding = MUSIC_BINDINGS[contextId];
    const ids = binding.themeTrackId
      ? [binding.themeTrackId, ...binding.playlistTrackIds]
      : binding.playlistTrackIds;
    for (const id of ids) {
      const asset = getAudioAsset(id);
      if (!asset) errors.push(`${contextId} references missing audio asset ${id}`);
      else if (asset.id[0] !== 'm') {
        errors.push(`${contextId} references non-music audio asset ${id}`);
      }
    }
  }

  for (const [cue, id] of Object.entries(SFX_BINDINGS)) {
    const asset = getAudioAsset(id);
    if (!asset) errors.push(`${cue} references missing audio asset ${id}`);
    else if (asset.id[0] !== 's') errors.push(`${cue} references non-SFX audio asset ${id}`);
  }
  for (const [scene, path] of Object.entries(AMBIENCE_BINDINGS)) {
    if (!AUDIO_CATALOGUE.some((asset) => asset.id.startsWith('ambience:') && asset.path === path))
      errors.push(`${scene} references missing or incorrect ambience asset ${path}`);
  }
  return errors;
}
