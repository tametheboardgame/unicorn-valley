import Phaser from 'phaser';
import { isSceneKey } from '../scenes/SceneKeys';
import { ensureSceneRegistered } from '../scenes/SceneManifest';
import { ensureStarlightBeachScene } from '../scenes/StarlightBeachSceneRegistration';
import { getBrowserSaveService } from '../save/browserSaveService';
import {
  resolveContinueDestination,
  STARLIGHT_BEACH_CONTINUE_LOCATION_ID,
} from '../save/ContinueLocation';

interface MutableTitleScene extends Phaser.Scene {
  continueScene: string;
  starting: boolean;
  resetArmed: boolean;
  statusText: Phaser.GameObjects.Text | null;
  storageUnavailable: boolean;
  unsupportedSaveVersion: boolean;
}

const TITLE_SCENE_KEY = 'TitleScene';

function asMutableTitleScene(scene: Phaser.Scene): MutableTitleScene {
  return scene as unknown as MutableTitleScene;
}

export class ContinueRestoreManager {
  private beachRegistration: Promise<void> | null = null;
  private lastTitleScene: Phaser.Scene | null = null;

  public constructor(private readonly game: Phaser.Game) {
    this.prepareLazyDestination();
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
    this.game.events.once(Phaser.Core.Events.DESTROY, () => {
      this.game.events.off(Phaser.Core.Events.POST_STEP, this.update, this);
    });
  }

  private prepareLazyDestination(): void {
    const loadResult = getBrowserSaveService().loadWithResult();
    const save = loadResult.status === 'loaded' ? loadResult.save : null;
    const locationId = save?.profile.name ? save.profile.currentLocationId : undefined;
    if (locationId !== STARLIGHT_BEACH_CONTINUE_LOCATION_ID) {
      return;
    }
    this.ensureBeachRegistered();
  }

  private ensureBeachRegistered(): Promise<void> {
    this.beachRegistration ??= ensureStarlightBeachScene(this.game);
    return this.beachRegistration;
  }

  private update(): void {
    const scene = this.game.scene.getScene(TITLE_SCENE_KEY);
    if (!scene?.scene.isActive()) {
      this.lastTitleScene = null;
      return;
    }

    const title = asMutableTitleScene(scene);
    if (title.unsupportedSaveVersion || title.storageUnavailable) {
      this.lastTitleScene = scene;
      return;
    }

    const loadResult = getBrowserSaveService().loadWithResult();
    if (loadResult.status === 'storage-failed') {
      this.lastTitleScene = scene;
      return;
    }

    const save = loadResult.status === 'loaded' ? loadResult.save : null;
    if (!save?.profile.name) {
      this.lastTitleScene = scene;
      return;
    }

    const destination = resolveContinueDestination(save.profile.currentLocationId);
    const { sceneKey } = destination;

    if (destination.lazyScene && !this.game.scene.keys[sceneKey]) {
      if (!isSceneKey(sceneKey)) {
        return;
      }
      if (!title.starting) {
        title.starting = true;
        title.statusText?.setText('Opening your saved place…');
      }
      const registration =
        sceneKey === 'StarlightBeachScene'
          ? this.ensureBeachRegistered()
          : ensureSceneRegistered(this.game, sceneKey);
      void registration.then(() => {
        if (!scene.scene.isActive()) {
          return;
        }
        title.continueScene = sceneKey;
        title.starting = false;
        if (!title.resetArmed) {
          title.statusText?.setText(destination.status);
        }
      });
      this.lastTitleScene = scene;
      return;
    }

    title.continueScene = sceneKey;
    if ((!title.starting && !title.resetArmed) || this.lastTitleScene !== scene) {
      title.statusText?.setText(destination.status);
    }
    this.lastTitleScene = scene;
  }
}

let manager: ContinueRestoreManager | null = null;

export function getContinueRestoreManager(game: Phaser.Game): ContinueRestoreManager {
  manager ??= new ContinueRestoreManager(game);
  return manager;
}
