import type { VerticalSliceSfx } from '../game/audio/VerticalSliceAudio';
import { LOOKOUT_CHIME_CUES } from '../game/audio/WorldSoundEffects';
import { type AudioCatalogueEntry, WORLD_AUDIO_CATALOGUE } from '../generated/worldAudioCatalogue';
import { ACTIVITY_SFX_CUES } from './activityAudioCues';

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

// New authored cues are optional until the corresponding local file is
// catalogued. An absent or miscategorised file keeps the existing fallback.
export const WORLD_SFX_CUES = [
  'dialogue',
  'quest-complete',
  'friendship',
  'door',
  'decoration',
  'race-jump',
  'race-boost',
  'race-impact',
  'race-finish',
  'hoof-grass',
  'hoof-stone',
  'hoof-wood',
  'hoof-sand',
  'hoof-water',
  'fountain-splash',
  'village-chime',
  'playground-slide',
  'playground-seesaw',
  'playground-climb',
  'bench-sit',
  'lookout-bell',
  ...LOOKOUT_CHIME_CUES,
  'brook-crystal-tap',
] as const satisfies readonly VerticalSliceSfx[];

export function availableWorldSfxBindings(
  catalogue: readonly AudioCatalogueEntry[] = WORLD_AUDIO_CATALOGUE,
): Partial<Record<VerticalSliceSfx, string>> {
  const bindings: Partial<Record<VerticalSliceSfx, string>> = {};
  for (const cue of WORLD_SFX_CUES) {
    const id = `sfx:world/${cue}`;
    const path = `/audio/sfx/world/${cue}.mp3`;
    if (catalogue.some((asset) => asset.id === id && asset.path === path)) bindings[cue] = id;
  }
  return bindings;
}

export function availableActivitySfxBindings(
  catalogue: readonly AudioCatalogueEntry[] = WORLD_AUDIO_CATALOGUE,
): Partial<Record<VerticalSliceSfx, string>> {
  const bindings: Partial<Record<VerticalSliceSfx, string>> = {};
  for (const cue of ACTIVITY_SFX_CUES) {
    const id = `sfx:activities/${cue}`;
    const path = `/audio/sfx/activities/${cue}.mp3`;
    if (catalogue.some((asset) => asset.id === id && asset.path === path)) bindings[cue] = id;
  }
  return bindings;
}
export const SFX_BINDINGS: Partial<Record<VerticalSliceSfx, string>> = {
  ...availableWorldSfxBindings(),
  ...availableActivitySfxBindings(),
  ui: 'sfx:ui-soft-chime',
  'ui-back': 'sfx:ui/ui-back',
  discovery: 'sfx:discoveries/discovery',
  collect: 'sfx:pilot/collect',
  'pip-appears': 'sfx:pilot/pip-poof',
};

export const INTERACTION_SFX_BINDINGS: Readonly<Record<string, VerticalSliceSfx>> = {
  'interaction:meadow-depth:windmill-bell': 'lookout-bell',
  'interaction:brook-depth:singing-crystals': 'brook-crystal-tap',
  'interaction:grotto-note-low': 'crystal-note-low',
  'interaction:grotto-note-bright': 'crystal-note-bright',
  'interaction:grotto-note-bell': 'crystal-note-bell',
  'interaction:display-stump': 'ui',
  'interaction:meadow-ribbon-board': 'ui',
  'interaction:village-life:fountain-splash': 'fountain-splash',
  'interaction:village-life:bench': 'bench-sit',
  'world-interaction:r6-5:village-chime': 'village-chime',
  'world-interaction:r6-5:village-playground-slide': 'playground-slide',
  'world-interaction:r6-5:village-playground-seesaw': 'playground-seesaw',
  'world-interaction:r6-5:village-playground-climbing-frame': 'playground-climb',
  'world-interaction:r6-5:meadow-puddle': 'fountain-splash',
  'world-interaction:r6-5:beach-driftwood-chime': 'village-chime',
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

/** Scene-specific beds; the presence of a catalogue entry activates an optional
 * authored asset. The approved Glade stream remains a mandatory asset. */
export const AMBIENCE_ASSETS = {
  stream: 'ambience:glade/stream',
  meadow: 'ambience:world/meadow',
  hearth: 'ambience:world/hearth',
  fountain: 'ambience:world/fountain',
  cascade: 'ambience:world/cascade',
  cavern: 'ambience:world/cavern',
  woodland: 'ambience:world/woodland',
  surf: 'ambience:world/surf',
} as const;
export type AmbienceAssetId = (typeof AMBIENCE_ASSETS)[keyof typeof AMBIENCE_ASSETS];
export type AmbienceSource =
  | 'constant'
  | 'glade-stream'
  | 'fountain'
  | 'cascade'
  | 'surf'
  | 'cottage-hearth';
export interface AmbienceLayerBinding {
  id: AmbienceAssetId;
  source: AmbienceSource;
  /** Layer gain relative to the existing ambience master mix. Earlier layers
   * have priority when their combined gain would exceed the mix budget. */
  gain: number;
}
export interface AmbienceLayer extends AmbienceLayerBinding {
  path: string;
}

const glade = [
  { id: AMBIENCE_ASSETS.stream, source: 'glade-stream', gain: 1 },
  { id: AMBIENCE_ASSETS.meadow, source: 'constant', gain: 0.26 },
] as const satisfies readonly AmbienceLayerBinding[];
const meadow = [
  { id: AMBIENCE_ASSETS.meadow, source: 'constant', gain: 0.34 },
] as const satisfies readonly AmbienceLayerBinding[];
// Owner listening showed these quiet source recordings were masked by music.
// Rebalanced individually; preserve the existing combined ambience ceiling.
const woodland = [
  { id: AMBIENCE_ASSETS.woodland, source: 'constant', gain: 0.95 },
] as const satisfies readonly AmbienceLayerBinding[];

export const AMBIENCE_BINDINGS: Readonly<Record<string, readonly AmbienceLayerBinding[]>> = {
  MoonflowerGladeScene: glade,
  MoonflowerPatchScene: glade,
  CottageInteriorScene: [{ id: AMBIENCE_ASSETS.hearth, source: 'cottage-hearth', gain: 1 }],
  SunbeamVillageScene: [
    { id: AMBIENCE_ASSETS.fountain, source: 'fountain', gain: 0.58 },
    { id: AMBIENCE_ASSETS.meadow, source: 'constant', gain: 0.12 },
  ],
  RainbowMeadowScene: meadow,
  WindmillLookoutScene: meadow,
  CrystalBrookScene: [{ id: AMBIENCE_ASSETS.cascade, source: 'cascade', gain: 0.78 }],
  CrystalGrottoScene: [{ id: AMBIENCE_ASSETS.cavern, source: 'constant', gain: 1 }],
  WhisperingWoodsScene: woodland,
  FireflyGroveScene: woodland,
  WoodsCupEntryScene: woodland,
  StarlightBeachScene: [{ id: AMBIENCE_ASSETS.surf, source: 'surf', gain: 0.7 }],
  CoralBeachcombingActivityScene: [{ id: AMBIENCE_ASSETS.surf, source: 'constant', gain: 0.22 }],
};

export const MAX_AMBIENCE_LAYERS = 2;
const bakeryAmbience = [
  { id: AMBIENCE_ASSETS.hearth, source: 'constant', gain: 0.9 },
] as const satisfies readonly AmbienceLayerBinding[];

/** The registered interior scene is shared by shops and homes. Do not infer
 * interior ambience from its shared scene/music context. */
export function planAmbienceLayers(
  sceneKey: string,
  interiorId?: string | null,
): readonly AmbienceLayerBinding[] {
  if (sceneKey === 'VillageInteriorScene' || sceneKey === 'R6VillageInteriorScene')
    return interiorId === 'bakery' ? bakeryAmbience : [];
  return AMBIENCE_BINDINGS[sceneKey] ?? [];
}

export function resolveAmbienceLayers(
  sceneKey: string,
  interiorId?: string | null,
  catalogue: readonly AudioCatalogueEntry[] = WORLD_AUDIO_CATALOGUE,
): readonly AmbienceLayer[] {
  const layers: AmbienceLayer[] = [];
  for (const binding of planAmbienceLayers(sceneKey, interiorId)) {
    const asset = catalogue.find((entry) => entry.id === binding.id);
    if (
      asset &&
      /^\/audio\/ambience\/[a-z0-9/-]+\.mp3$/.test(asset.path) &&
      !layers.some((layer) => layer.path === asset.path)
    ) {
      layers.push({ ...binding, path: asset.path });
    }
    if (layers.length === MAX_AMBIENCE_LAYERS) break;
  }
  return layers;
}

export function resolveAmbiencePath(sceneKey: string): string | null {
  return resolveAmbienceLayers(sceneKey)[0]?.path ?? null;
}

export function resolveMusicContext(sceneKey: string, raceActive = true): MusicContextId | null {
  const context = SCENE_MUSIC_CONTEXT[sceneKey] ?? null;
  return context === 'race' && !raceActive ? null : context;
}

export function resolveInteractionSfxCue(interactionId: string): VerticalSliceSfx | null {
  return INTERACTION_SFX_BINDINGS[interactionId] ?? null;
}

export function getAudioAsset(id: string | null | undefined): AudioCatalogueEntry | null {
  return id ? (WORLD_AUDIO_CATALOGUE.find((entry) => entry.id === id) ?? null) : null;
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
  // Planned optional beds are intentionally absent until their original asset
  // is approved and catalogued. Do not fetch missing paths at runtime.
  if (!getAudioAsset(AMBIENCE_ASSETS.stream)) errors.push('Required Glade stream asset is missing');
  for (const [scene, bindings] of [
    ...Object.entries(AMBIENCE_BINDINGS),
    ['bakery', bakeryAmbience] as const,
  ]) {
    if (bindings.length > MAX_AMBIENCE_LAYERS)
      errors.push(`${scene} exceeds the ambience layer limit`);
    for (const binding of bindings) {
      if (!Number.isFinite(binding.gain) || binding.gain < 0 || binding.gain > 1)
        errors.push(`${scene} has invalid ambience gain`);
      const asset = getAudioAsset(binding.id);
      if (asset && !/^\/audio\/ambience\/[a-z0-9/-]+\.mp3$/.test(asset.path))
        errors.push(`${scene} references non-ambience asset ${binding.id}`);
    }
  }
  return errors;
}
