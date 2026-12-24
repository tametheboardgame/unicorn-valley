import { isPagesPreviewHost } from '../config/pagesPreviewHost';
import Phaser from 'phaser';
import { getFireflyLanternWorldManager } from '../activities/FireflyLanternWorldManager';
import { getAudioWorldManager } from '../audio/AudioWorldManager';
import { getAtmosphericTimeWorldManager } from '../atmosphere/AtmosphericTimeWorldManager';
import { getMagicalWeatherWorldManager } from '../atmosphere/MagicalWeatherWorldManager';
import { getSecretDiscoveryWorldManager } from '../discovery/SecretDiscoveryWorldManager';
import { getWhisperingWoodsSecretWorldManager } from '../discovery/WhisperingWoodsSecretWorldManager';
import { getClickToMoveManager } from '../input/ClickToMoveManager';
import { getBrowserQuestEngine } from '../quests/browserQuestEngine';
import { getRacePlayerControlManager } from '../racing/RacePlayerControlManager';
import { getRacePlaytestRecoveryManager } from '../racing/RacePlaytestRecoveryManager';
import { getBrowserPipEggArcService } from '../story/browserPipEggArc';
import { getCrystalBrookStoryWorldManager } from '../story/CrystalBrookStoryWorldManager';
import { getLumiWoodsWorldManager } from '../story/LumiWoodsWorldManager';
import { getPebbleCollectionWorldManager } from '../story/PebbleCollectionWorldManager';
import { getPipEggWorldManager } from '../story/PipEggWorldManager';
import { getSettingsAudioControlsManager } from '../ui/SettingsAudioControlsManager';
import { getCreatorDelightPresentationManager } from '../visual/CreatorDelightPresentationManager';
import { getEnvironmentProductionPresentationManager } from '../visual/EnvironmentProductionPresentationManager';
import { getUiProductionPresentationManager } from '../visual/UiProductionPresentationManager';
import { getVisualTighteningManager } from '../visual/VisualTighteningManager';
import { getR5RegionGatewayManager } from '../world/R5RegionGatewayManager';
import { getWorldOcclusionManager } from '../world/WorldOcclusionManager';
import { getWorldTraversalPolishManager } from '../world/WorldTraversalPolishManager';
import { ensureSceneRegistered } from './SceneManifest';
import { ensureStarlightBeachScene } from './StarlightBeachSceneRegistration';

const DIAGNOSTIC_SCENES: Record<string, string> = {
  'resize-test': 'ResizeTestScene',
  'movement-test': 'MovementTestScene',
  'dialogue-test': 'DialogueTestScene',
  creator: 'UnicornCreatorScene',
  glade: 'MoonflowerGladeScene',
  cottage: 'CottageInteriorScene',
  village: 'SunbeamVillageScene',
  meadow: 'RainbowMeadowScene',
  'race-hub': 'RainbowRunEntryScene',
  brook: 'CrystalBrookScene',
  woods: 'WhisperingWoodsScene',
  beach: 'StarlightBeachScene',
  inventory: 'InventoryScene',
  shop: 'ShopScene',
  wonderbook: 'WonderbookScene',
  'firefly-lantern': 'FireflyLanternScene',
  'nova-race': 'NovaTutorialRaceScene',
  'pip-egg-hatch': 'PipEggHatchScene',
  race: 'RaceScene',
};

export class BootScene extends Phaser.Scene {
  public constructor() {
    super('BootScene');
  }

  public create(): void {
    getBrowserQuestEngine();
    getBrowserPipEggArcService();
    getPipEggWorldManager(this.sys.game);
    getSecretDiscoveryWorldManager(this.sys.game);
    getWhisperingWoodsSecretWorldManager(this.sys.game);
    getPebbleCollectionWorldManager(this.sys.game);
    getCrystalBrookStoryWorldManager(this.sys.game);
    getLumiWoodsWorldManager(this.sys.game);
    getFireflyLanternWorldManager(this.sys.game);
    getAudioWorldManager(this.sys.game);
    getSettingsAudioControlsManager(this.sys.game);
    getAtmosphericTimeWorldManager(this.sys.game);
    getMagicalWeatherWorldManager(this.sys.game);
    getClickToMoveManager(this.sys.game);
    getWorldOcclusionManager(this.sys.game);
    getVisualTighteningManager(this.sys.game);
    getWorldTraversalPolishManager(this.sys.game);
    getEnvironmentProductionPresentationManager(this.sys.game);
    getUiProductionPresentationManager(this.sys.game);
    getCreatorDelightPresentationManager(this.sys.game);
    getR5RegionGatewayManager(this.sys.game);
    getRacePlayerControlManager(this.sys.game);
    getRacePlaytestRecoveryManager(this.sys.game);

    void import('../runtime/BootDeferredManagers').then(({ startBootDeferredManagers }) => {
      startBootDeferredManagers(this.sys.game);
    });

    const query = new URLSearchParams(globalThis.location.search);
    const requestedScene = query.get('scene');
    // A one-shot practice deep link on development and branch previews only.
    const arcadePreview =
      requestedScene &&
      [
        'pier-puck',
        'tidepool-billiards',
        'critter-crossing',
        'pier-pulse',
        'lantern-darts',
        'moonlight-maze',
        'pearl-pitch',
        'cloud-claw',
        'starlight-reels',
        'moonbeam-golf',
      ].includes(requestedScene) &&
      query.get('diagnostics') === '1' &&
      (import.meta.env.DEV || isPagesPreviewHost(location.hostname));
    if (arcadePreview) this.registry.set('arcadePreview', requestedScene);
    const previewScene = arcadePreview
      ? 'JustGamesScene'
      : requestedScene === 'rider-trial'
        ? 'RiderTrialScene'
        : requestedScene === 'crystal-race-hub'
          ? 'CrystalCupEntryScene'
          : null;
    if (previewScene && query.get('diagnostics') === '1') {
      void ensureSceneRegistered(this.sys.game, previewScene)
        .then(() => {
          if (this.scene.isActive()) this.startTargetScene(previewScene);
        })
        .catch(() => {
          if (this.scene.isActive()) this.startTargetScene('TitleScene');
        });
      return;
    }

    const targetScene = (requestedScene && DIAGNOSTIC_SCENES[requestedScene]) || 'TitleScene';
    if (targetScene === 'StarlightBeachScene') {
      void this.startBeachAfterRegistration();
      return;
    }
    this.startTargetScene(targetScene);
  }

  private async startBeachAfterRegistration(): Promise<void> {
    await ensureStarlightBeachScene(this.sys.game);
    if (!this.scene.isActive()) {
      return;
    }
    this.startTargetScene('StarlightBeachScene');
  }

  private startTargetScene(targetScene: string): void {
    this.registry.set('postPreloadScene', targetScene);
    this.scene.start('PreloadScene');
  }
}
