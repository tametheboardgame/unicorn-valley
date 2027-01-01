import { describe, expect, it } from 'vitest';
import {
  AMBIENCE_ASSETS,
  availableWorldSfxBindings,
  INTERACTION_SFX_BINDINGS,
  planAmbienceLayers,
  resolveAmbienceLayers,
  MAX_AMBIENCE_LAYERS,
  MUSIC_BINDINGS,
  resolveAmbiencePath,
  resolveContextPlaylist,
  resolveInteractionSfxCue,
  resolveMusicContext,
  SFX_BINDINGS,
  validateAudioBindings,
} from '../../content/audioBindings';

describe('WP19H audio integration bindings', () => {
  it('maps the playable area families to explicit music contexts', () => {
    expect(resolveMusicContext('TitleScene')).toBe('title-creator');
    expect(resolveMusicContext('MoonflowerGladeScene')).toBe('glade-cottage');
    expect(resolveMusicContext('CottageDecorateScene')).toBe('glade-cottage');
    expect(resolveMusicContext('SunbeamVillageScene')).toBe('village-interiors');
    expect(resolveMusicContext('ShopScene')).toBe('village-interiors');
    expect(resolveMusicContext('RainbowMeadowScene')).toBe('meadow');
    expect(resolveMusicContext('CrystalGrottoScene')).toBe('grotto');
    expect(resolveMusicContext('CrystalariumActivityScene')).toBe('grotto');
    expect(resolveMusicContext('StarlightArcadeScene')).toBe('arcade');
    expect(resolveMusicContext('MoonbeamGolfScene')).toBe('arcade');
    expect(resolveMusicContext('GrandFinalExpressScene')).toBe('championship');
    expect(resolveMusicContext('GrandFinalRoomScene')).toBe('championship');
    expect(resolveMusicContext('JustGamesScene')).toBe('title-creator');
    expect(resolveMusicContext('FireflyLanternScene')).toBe('woods-nook-grove');
    expect(resolveMusicContext('StarlightBeachScene')).toBe('beach');
    expect(resolveMusicContext('RainbowRunEntryScene')).toBe('meadow');
    expect(resolveMusicContext('CrystalCupEntryScene')).toBe('brook-grotto');
    expect(resolveMusicContext('RaceScene')).toBe('race');
  });

  it('uses race music only during an active run', () => {
    for (const scene of ['RaceScene', 'NovaTutorialRaceScene', 'RiderTrialScene']) {
      expect(resolveMusicContext(scene, false)).toBeNull();
      expect(resolveMusicContext(scene, true)).toBe('race');
    }
  });
  it('assigns existing playlists and the approved Starlight Beach theme', () => {
    expect(resolveContextPlaylist('title-creator')).toHaveLength(1);
    expect(resolveContextPlaylist('glade-cottage')).toHaveLength(2);
    expect(resolveContextPlaylist('village-interiors')).toHaveLength(3);
    expect(resolveContextPlaylist('brook-grotto')).toHaveLength(2);
    expect(resolveContextPlaylist('woods-nook-grove')).toHaveLength(2);
    expect(resolveContextPlaylist('race')).toHaveLength(1);
    expect(MUSIC_BINDINGS.beach.themeTrackId).toBe('music:starlight-beach/13-boardwalk-dash');
    expect(resolveContextPlaylist('beach')).toHaveLength(1);
    expect(resolveContextPlaylist('beach')[0]?.path).toContain('13 - Boardwalk Dash.mp3');
  });

  it('leaves context-free modals free to inherit the current area music', () => {
    expect(resolveMusicContext('SettingsScene')).toBeNull();
    expect(resolveMusicContext('InventoryScene')).toBeNull();
    expect(resolveMusicContext('WonderbookScene')).toBeNull();
  });

  it('binds the available authored SFX and leaves other cues eligible for fallback', () => {
    expect(SFX_BINDINGS.ui).toBe('sfx:ui-soft-chime');
    expect(SFX_BINDINGS['ui-back']).toBe('sfx:ui/ui-back');
    expect(SFX_BINDINGS.discovery).toBe('sfx:discoveries/discovery');
    expect(SFX_BINDINGS.dialogue).toBe(availableWorldSfxBindings().dialogue);
    expect(SFX_BINDINGS.collect).toBe('sfx:pilot/collect');
    expect(SFX_BINDINGS['pip-appears']).toBe('sfx:pilot/pip-poof');
  });

  it('resolves optional object sounds from stable interaction IDs', () => {
    expect(INTERACTION_SFX_BINDINGS).toHaveProperty('interaction:display-stump');
    expect(resolveInteractionSfxCue('interaction:display-stump')).toBe('ui');
    expect(resolveInteractionSfxCue('interaction:meadow-ribbon-board')).toBe('ui');
    expect(resolveInteractionSfxCue('interaction:not-assigned')).toBeNull();
  });

  it('binds the approved stream only to its intended outdoors areas and gates new beds on the local catalogue', () => {
    expect(resolveAmbiencePath('MoonflowerGladeScene')).toBe('/audio/ambience/glade/stream.mp3');
    const oldCatalogue = [{ id: AMBIENCE_ASSETS.stream, path: '/audio/ambience/glade/stream.mp3' }];
    expect(resolveAmbienceLayers('MoonflowerGladeScene', null, oldCatalogue)).toHaveLength(1);
    expect(resolveAmbienceLayers('CottageInteriorScene', null, oldCatalogue)).toHaveLength(0);
    expect(resolveAmbienceLayers('StarlightBeachScene', null, oldCatalogue)).toHaveLength(0);

    expect(planAmbienceLayers('MoonflowerPatchScene').map(({ id }) => id)).toEqual([
      AMBIENCE_ASSETS.stream,
      AMBIENCE_ASSETS.meadow,
    ]);
    expect(planAmbienceLayers('CottageInteriorScene').map(({ id }) => id)).toEqual([
      AMBIENCE_ASSETS.hearth,
    ]);
    expect(planAmbienceLayers('SunbeamVillageScene').map(({ id }) => id)).toEqual([
      AMBIENCE_ASSETS.fountain,
      AMBIENCE_ASSETS.meadow,
    ]);
    expect(planAmbienceLayers('StarlightBeachScene').map(({ id }) => id)).toEqual([
      AMBIENCE_ASSETS.surf,
    ]);
    expect(planAmbienceLayers('VillageInteriorScene', 'bakery').map(({ id }) => id)).toEqual([
      AMBIENCE_ASSETS.hearth,
    ]);
    for (const variant of ['library', 'accessory-shop', 'rosehip-cottage', null])
      expect(planAmbienceLayers('VillageInteriorScene', variant)).toHaveLength(0);
    for (const key of [
      'TitleScene',
      'StarlightArcadeScene',
      'RaceScene',
      'CrystalariumActivityScene',
      'HollowTreeNookScene',
    ])
      expect(planAmbienceLayers(key)).toHaveLength(0);
  });

  it('limits each scene to distinct local authored ambience assets and leaves missing or invalid optional layers silent', () => {
    const fullCatalogue = Object.values(AMBIENCE_ASSETS).map((id) => ({
      id,
      path: `/audio/${id.replace(':', '/')}.mp3`,
    }));
    for (const scene of [
      'MoonflowerGladeScene',
      'SunbeamVillageScene',
      'CrystalBrookScene',
      'WhisperingWoodsScene',
    ]) {
      const resolved = resolveAmbienceLayers(scene, null, fullCatalogue);
      expect(resolved.length).toBeGreaterThan(0);
      expect(resolved.length).toBeLessThanOrEqual(MAX_AMBIENCE_LAYERS);
      expect(new Set(resolved.map(({ path }) => path)).size).toBe(resolved.length);
    }
    expect(
      resolveAmbienceLayers('CrystalBrookScene', null, [
        { id: AMBIENCE_ASSETS.cascade, path: '/audio/music/no.mp3' },
      ]),
    ).toHaveLength(0);
  });

  it('raises only the owner-requested ambience beds and keeps the approved water and beach mixes', () => {
    expect(planAmbienceLayers('CottageInteriorScene')[0]?.gain).toBe(1);
    expect(planAmbienceLayers('VillageInteriorScene', 'bakery')[0]?.gain).toBe(0.9);
    for (const scene of ['WhisperingWoodsScene', 'FireflyGroveScene', 'WoodsCupEntryScene'])
      expect(planAmbienceLayers(scene)[0]?.gain).toBe(0.95);
    expect(planAmbienceLayers('CrystalGrottoScene')[0]?.gain).toBe(1);
    expect(planAmbienceLayers('MoonflowerGladeScene').map(({ gain }) => gain)).toEqual([1, 0.26]);
    expect(planAmbienceLayers('StarlightBeachScene')[0]?.gain).toBe(0.7);
    expect(planAmbienceLayers('CoralBeachcombingActivityScene')[0]?.gain).toBe(0.22);
    expect(planAmbienceLayers('CrystalBrookScene')[0]?.gain).toBe(0.78);
    expect(planAmbienceLayers('SunbeamVillageScene').map(({ gain }) => gain)).toEqual([0.58, 0.12]);
  });

  it('contains no dangling authored asset references', () => {
    expect(validateAudioBindings()).toEqual([]);
  });
});
