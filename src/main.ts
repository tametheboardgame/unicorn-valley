import Phaser from 'phaser';
import './style.css';
import './portraitConceptControls.css';
import './titlePortraitControls.css';
import './uiEnamel.css';
import { getContinueRestoreManager } from './game/application/ContinueRestoreManager';
import { gameConfig } from './game/config/gameConfig';
import {
  getCoreSceneInteractionBridge,
  patchCoreSceneInteractionHandlers,
} from './game/interaction/CoreSceneInteractionBridge';
import { getWorldInteractionCoordinator } from './game/interaction/WorldInteractionCoordinator';
import { getClickToMoveManager } from './game/input/ClickToMoveManager';
import { installDynamicImportRecovery } from './game/runtime/DynamicImportRecovery';
import { installGlobalFullscreenControl } from './game/ui/GlobalFullscreenControl';
import { getLegacyWorldFeedbackMigrationManager } from './game/ui/LegacyWorldFeedbackMigrationManager';
import { browserHasRaceTouchCapability } from './game/ui/RaceTouchCapability';
import { getTitlePortraitControlsManager } from './game/ui/TitlePortraitControlsManager';
import { getR5FinalTighteningManager } from './game/visual/R5FinalTighteningManager';
import { getExplorationGeometryPresentationManager } from './game/world/ExplorationGeometryPresentationManager';
import { getExplorationPathPolishManager } from './game/world/ExplorationPathPolishManager';
import { getWorldLayerAlignmentManager } from './game/world/WorldLayerAlignmentManager';

installDynamicImportRecovery();
patchCoreSceneInteractionHandlers();
// Include controls mounted outside the canvas shell, such as the portrait title menu.
const suppressGameContextMenu = (event: Event): void => {
  if (
    event.target instanceof Element &&
    !event.target.closest(
      'input:not([type]), input[type="text"], input[type="search"], textarea, [contenteditable="true"]',
    )
  ) {
    event.preventDefault();
  }
};
document.addEventListener('contextmenu', suppressGameContextMenu, true);
const game = new Phaser.Game(gameConfig);
game.events.once('destroy', () =>
  document.removeEventListener('contextmenu', suppressGameContextMenu, true),
);
const disposeFullscreen = installGlobalFullscreenControl();
if (disposeFullscreen) game.events.once('destroy', disposeFullscreen);
const diagnosticsEnabled =
  new URLSearchParams(globalThis.location.search).get('diagnostics') === '1';

let explorationShellManagerReady: Promise<void> | null = null;
function ensureExplorationShellManagerInstalled(): Promise<void> {
  explorationShellManagerReady ??= import('./game/ui/ExplorationShellWorldManager').then(
    ({ getExplorationShellWorldManager }) => {
      getExplorationShellWorldManager(game);
    },
  );
  return explorationShellManagerReady;
}

if (diagnosticsEnabled) {
  void Promise.all([
    import('./game/testing/BrowserDiagnostics'),
    ensureExplorationShellManagerInstalled(),
  ]).then(([{ installBrowserDiagnostics }]) => {
    installBrowserDiagnostics(game);
  });
}

getCoreSceneInteractionBridge(game);
getWorldInteractionCoordinator(game);
getLegacyWorldFeedbackMigrationManager(game);
getClickToMoveManager(game);
getContinueRestoreManager(game);
getTitlePortraitControlsManager(game);
getExplorationGeometryPresentationManager(game);
getExplorationPathPolishManager(game);
getWorldLayerAlignmentManager(game);
getR5FinalTighteningManager(game);

void Promise.all([
  import('./game/scenes/InventoryScene'),
  import('./game/scenes/WonderbookScene'),
  import('./game/scenes/ShopScene'),
]).then(([{ InventoryScene }, { WonderbookScene }, { ShopScene }]) => {
  if (!game.scene.keys.InventoryScene) {
    game.scene.add('InventoryScene', InventoryScene);
  }
  if (!game.scene.keys.WonderbookScene) {
    game.scene.add('WonderbookScene', WonderbookScene);
  }
  if (!game.scene.keys.ShopScene) {
    game.scene.add('ShopScene', ShopScene);
  }
});

void ensureExplorationShellManagerInstalled();

void import('./game/ui/ModalConceptPresentationManager').then(
  ({ getModalConceptPresentationManager }) => {
    getModalConceptPresentationManager(game);
  },
);

// The exploration shell is the single concept-grade canvas presentation. The cleanup
// manager remains temporarily responsible only for scene-owned legacy world copy.
void import('./game/ui/DesktopConceptCleanupManager').then(
  ({ getDesktopConceptCleanupManager }) => {
    getDesktopConceptCleanupManager(game);
  },
);

void import('./game/ui/PortraitConceptPresentationManager').then(
  ({ getPortraitConceptPresentationManager }) => {
    getPortraitConceptPresentationManager(game);
  },
);

void import('./game/economy/EconomyRewardWorldManager').then(({ getEconomyRewardWorldManager }) => {
  getEconomyRewardWorldManager();
});

void import('./game/activities/RepeatableActivityEntryWorldManager').then(
  ({ getRepeatableActivityEntryWorldManager }) => {
    getRepeatableActivityEntryWorldManager(game);
  },
);

void Promise.all([
  import('./game/scenes/R6VillageInteriorScene'),
  import('./game/scenes/HollowTreeNookScene'),
  import('./game/scenes/WindmillLookoutScene'),
  import('./game/scenes/CrystalGrottoScene'),
  import('./game/scenes/FireflyGroveScene'),
]).then(
  ([
    { VillageInteriorScene },
    { HollowTreeNookScene },
    { WindmillLookoutScene },
    { CrystalGrottoScene },
    { FireflyGroveScene },
  ]) => {
    if (!game.scene.keys.VillageInteriorScene) {
      game.scene.add('VillageInteriorScene', VillageInteriorScene);
    }
    if (!game.scene.keys.HollowTreeNookScene) {
      game.scene.add('HollowTreeNookScene', HollowTreeNookScene);
    }
    if (!game.scene.keys.WindmillLookoutScene) {
      game.scene.add('WindmillLookoutScene', WindmillLookoutScene);
    }
    if (!game.scene.keys.CrystalGrottoScene) {
      game.scene.add('CrystalGrottoScene', CrystalGrottoScene);
    }
    if (!game.scene.keys.FireflyGroveScene) {
      game.scene.add('FireflyGroveScene', FireflyGroveScene);
    }
  },
);

void import('./game/world/VillageLifeWorldManager').then(({ getVillageLifeWorldManager }) => {
  getVillageLifeWorldManager(game);
});

void import('./game/world/GladeDepthWorldManager').then(({ getGladeDepthWorldManager }) => {
  getGladeDepthWorldManager(game);
});

void import('./game/story/WillowMoonflowerGladeWorldManager').then(
  ({ getWillowMoonflowerGladeWorldManager }) => {
    getWillowMoonflowerGladeWorldManager(game);
  },
);

void import('./game/world/MeadowDepthWorldManager').then(({ getMeadowDepthWorldManager }) => {
  getMeadowDepthWorldManager(game);
});

void import('./game/world/CrystalBrookDepthWorldManager').then(
  ({ getCrystalBrookDepthWorldManager }) => {
    getCrystalBrookDepthWorldManager(game);
  },
);

void import('./game/population/AmbientPopulationWorldManager').then(
  ({ getAmbientPopulationWorldManager }) => {
    getAmbientPopulationWorldManager(game);
  },
);

void import('./game/population/ResidentCollisionManager').then(
  ({ getResidentCollisionManager }) => {
    getResidentCollisionManager(game);
  },
);

void import('./game/world/WoodsDepthWorldManager').then(({ getWoodsDepthWorldManager }) => {
  getWoodsDepthWorldManager(game);
});

void import('./game/world/ExistingValleyQuestPackWorldManager').then(
  ({ getExistingValleyQuestPackWorldManager }) => {
    getExistingValleyQuestPackWorldManager(game);
  },
);

void import('./game/world/CrossRegionFollowUpWorldManager').then(
  ({ getCrossRegionFollowUpWorldManager }) => {
    getCrossRegionFollowUpWorldManager(game);
  },
);

void import('./game/story/StarlightBeachContentWorldManager').then(
  ({ getStarlightBeachContentWorldManager }) => {
    getStarlightBeachContentWorldManager(game);
  },
);

void import('./game/racing/R65RaceExpansionWorldManager').then(
  ({ getR65RaceExpansionWorldManager }) => {
    getR65RaceExpansionWorldManager(game);
  },
);

void import('./game/player/PlayerManeCoverageWorldManager').then(
  ({ getPlayerManeCoverageWorldManager }) => {
    getPlayerManeCoverageWorldManager(game);
  },
);

void import('./game/visual/R65WorldExperiencePresentationManager').then(
  ({ getR65WorldExperiencePresentationManager }) => {
    getR65WorldExperiencePresentationManager(game);
  },
);

void Promise.all([
  import('./game/world/R6RegionGatewayArtManager'),
  import('./game/world/R6RegionGatewayArtPerformanceManager'),
  import('./game/world/R6FinalPlaythroughCleanupManager'),
  import('./game/world/FinalGraphicsTighteningManager'),
]).then(
  ([
    { getR6RegionGatewayArtManager },
    { getR6RegionGatewayArtPerformanceManager },
    { getR6FinalPlaythroughCleanupManager },
    { getFinalGraphicsTighteningManager },
  ]) => {
    getR6RegionGatewayArtManager(game);
    getR6RegionGatewayArtPerformanceManager(game);
    getR6FinalPlaythroughCleanupManager(game);
    getFinalGraphicsTighteningManager(game);
  },
);

const creatorPortraitQuery = globalThis.matchMedia?.(
  '(pointer: coarse) and (max-width: 1199px) and (orientation: portrait)',
);
let creatorPortraitControlsLoaded = false;

function ensureCreatorPortraitControls(): void {
  if (!creatorPortraitQuery?.matches || creatorPortraitControlsLoaded) {
    return;
  }

  creatorPortraitControlsLoaded = true;
  void import('./game/ui/CreatorPortraitControlsManager').then(
    ({ getCreatorPortraitControlsManager }) => {
      getCreatorPortraitControlsManager(game);
    },
  );
}

ensureCreatorPortraitControls();
creatorPortraitQuery?.addEventListener('change', () => ensureCreatorPortraitControls());

const raceTouchPointerQuery = globalThis.matchMedia?.('(pointer: coarse), (any-pointer: coarse)');
let raceMobileControlsLoaded = false;

function ensureRaceMobileControls(): void {
  if (!browserHasRaceTouchCapability() || raceMobileControlsLoaded) {
    return;
  }

  raceMobileControlsLoaded = true;
  void import('./game/ui/RaceMobileControlsManager').then(({ getRaceMobileControlsManager }) => {
    getRaceMobileControlsManager(game);
  });
}

ensureRaceMobileControls();
raceTouchPointerQuery?.addEventListener('change', () => ensureRaceMobileControls());
