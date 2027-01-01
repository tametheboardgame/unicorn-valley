import { describe, expect, it } from 'vitest';
import {
  INTERACTION_SFX_BINDINGS,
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
    expect(SFX_BINDINGS.dialogue).toBeUndefined();
    expect(SFX_BINDINGS.collect).toBe('sfx:pilot/collect');
    expect(SFX_BINDINGS['pip-appears']).toBe('sfx:pilot/pip-poof');
  });

  it('resolves optional object sounds from stable interaction IDs', () => {
    expect(INTERACTION_SFX_BINDINGS).toHaveProperty('interaction:display-stump');
    expect(resolveInteractionSfxCue('interaction:display-stump')).toBe('ui');
    expect(resolveInteractionSfxCue('interaction:meadow-ribbon-board')).toBe('ui');
    expect(resolveInteractionSfxCue('interaction:not-assigned')).toBeNull();
  });

  it('binds the authored woodland stream only to its intended outdoors areas', () => {
    expect(resolveAmbiencePath('MoonflowerGladeScene')).toBe('/audio/ambience/glade/stream.mp3');
    expect(resolveAmbiencePath('CottageInteriorScene')).toBeNull();
    expect(resolveAmbiencePath('StarlightBeachScene')).toBeNull();
  });

  it('contains no dangling authored asset references', () => {
    expect(validateAudioBindings()).toEqual([]);
  });
});
