import Phaser from 'phaser';
import { HOLLOW_TREE_HEART_DISCOVERY_ID } from '../../content/r6GladeHomeContent';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { gameEventBus } from '../events/GameEventBus';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { getBrowserSaveService } from '../save/browserSaveService';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import {
  COTTAGE_SEMANTIC_ANCHOR_IDS,
  resolveCottageSemanticAnchor,
} from '../world/CottageSemanticAnchors';
import { MOONFLOWER_GLADE_MAP } from '../world/MoonflowerGladeMap';
import { worldDepthForY } from '../world/WorldDepth';
import { WORLD_PLAYER_NAME } from '../world/WorldTraversalPolishManager';
import {
  getLumaCompanionMode,
  LUMA_STAYS_HOME_FLAG,
  type LumaCompanionMode,
} from './LumaCompanionState';
import { LUMA_SPRITE_TEXTURE_KEY } from './LumaSpriteAsset';

const LUMA_COMPANION_CORNER = resolveCottageSemanticAnchor(
  COTTAGE_SEMANTIC_ANCHOR_IDS.companionCorner,
).position;

const COTTAGE = 'CottageInteriorScene';
const INTERACTION_OWNER = 'luma-companion';
const COMPANION_SCENES = new Set([
  COTTAGE,
  'MoonflowerGladeScene',
  'HollowTreeNookScene',
  'SunbeamVillageScene',
  'RainbowMeadowScene',
  'WindmillLookoutScene',
  'CrystalBrookScene',
  'CrystalGrottoScene',
  'WhisperingWoodsScene',
  'FireflyGroveScene',
  'StarlightBeachScene',
]);

export class LumaCompanionWorldManager {
  private actor: Phaser.GameObjects.Container | null = null;
  private scene: Phaser.Scene | null = null;
  private mode: LumaCompanionMode = 'unhatched';
  private needsSaveRead = true;
  private readonly saveService = getBrowserSaveService();
  private readonly unsubscribe = gameEventBus.on('SAVE_COMPLETED', () => {
    this.needsSaveRead = true;
  });

  public constructor(private readonly game: Phaser.Game) {}

  public update(): void {
    const activeScene = this.game.scene
      .getScenes(true)
      .find((scene) => COMPANION_SCENES.has(scene.sys.settings.key));
    if (!activeScene) {
      this.clear();
      return;
    }

    const sceneChanged = this.scene !== activeScene;
    const previousMode = this.mode;
    if (sceneChanged || this.needsSaveRead) {
      this.mode = getLumaCompanionMode(
        this.saveService.loadWithResult({ repairStorage: false }).save,
      );
      this.needsSaveRead = false;
    }
    if (sceneChanged || previousMode !== this.mode) {
      this.clear();
      this.scene = activeScene;
      activeScene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.clear, this);
      if (activeScene.sys.settings.key === COTTAGE && this.mode !== 'unhatched') {
        this.registerHomeChoice(activeScene);
      } else if (
        activeScene.sys.settings.key === 'MoonflowerGladeScene' &&
        this.mode === 'following'
      ) {
        this.registerGladeClue(activeScene);
      }
    }

    if (
      this.mode === 'unhatched' ||
      (this.mode === 'home' && activeScene.sys.settings.key !== COTTAGE)
    ) {
      return;
    }
    if (this.mode === 'home') {
      this.actor ??= this.createActor(
        activeScene,
        LUMA_COMPANION_CORNER.x,
        LUMA_COMPANION_CORNER.y,
      );
      return;
    }

    const player = activeScene.children.getByName(WORLD_PLAYER_NAME);
    if (!(player instanceof Phaser.Physics.Arcade.Sprite)) return;
    const bounds = activeScene.physics.world.bounds;
    const x = Phaser.Math.Clamp(
      player.x + (player.flipX ? 72 : -72),
      bounds.left + 20,
      bounds.right - 20,
    );
    const y = Phaser.Math.Clamp(player.y + 28, bounds.top + 20, bounds.bottom - 20);
    if (!this.actor?.active) {
      this.actor = this.createActor(activeScene, x, y);
    }

    const distance = Phaser.Math.Distance.Between(this.actor.x, this.actor.y, x, y);
    const blend = distance > 240 ? 1 : 1 - Math.exp(-this.game.loop.delta / 125);
    this.actor.setPosition(
      Phaser.Math.Linear(this.actor.x, x, blend),
      Phaser.Math.Linear(this.actor.y, y, blend),
    );
    this.actor.setDepth(Math.max(10, player.depth - 1));
  }

  public destroy(): void {
    this.unsubscribe();
    this.clear();
  }

  private registerHomeChoice(scene: Phaser.Scene): void {
    const staysHome = this.mode === 'home';
    getSceneInteractionRegistry(scene).replaceOwnerTargets(INTERACTION_OWNER, [
      {
        id: 'interaction:luma:home-choice',
        label: 'Luma’s corner',
        actionLabel: staysHome ? 'Come with me' : 'Stay home',
        actionKind: 'interact',
        position: LUMA_COMPANION_CORNER,
        interactionRadius: 112,
        priority: 20,
        directArea: { width: 80, height: 72 },
        result: { type: 'callback', activate: () => this.setHomePreference(scene, !staysHome) },
      },
    ]);
  }

  private registerGladeClue(scene: Phaser.Scene): void {
    const tree = MOONFLOWER_GLADE_MAP.landmarks.find(({ id }) => id === 'hollow-tree');
    if (!tree) return;
    getSceneInteractionRegistry(scene).replaceOwnerTargets(INTERACTION_OWNER, [
      {
        id: 'interaction:luma:hollow-tree-clue',
        label: 'Luma',
        actionLabel: 'Ask for a clue',
        actionKind: 'interact',
        position: { x: tree.approach.x - 100, y: tree.approach.y + 70 },
        interactionRadius: 85,
        worldAffordance: true,
        priority: 5,
        visible: () => this.actor?.active === true,
        result: {
          type: 'callback',
          activate: () => {
            const save = this.saveService.loadWithResult({ repairStorage: false }).save;
            const foundLight = save?.collections.discoveryIds.includes(
              HOLLOW_TREE_HEART_DISCOVERY_ID,
            );
            getWorldFeedbackPresenter(scene).showGuidance(
              foundLight
                ? 'Luma remembers the tree’s light. Your Star Jar can glow at home in the Cottage.'
                : 'Luma’s star twinkles towards the spiral marks on the Hollow Tree. Look by the roots.',
            );
          },
        },
      },
    ]);
  }

  private setHomePreference(scene: Phaser.Scene, staysHome: boolean): void {
    const save = this.saveService.loadWithResult({ repairStorage: false }).save;
    if (!save || getLumaCompanionMode(save) === 'unhatched') return;
    const result = this.saveService.saveWithResult({
      ...save,
      world: {
        ...save.world,
        flags: { ...save.world.flags, [LUMA_STAYS_HOME_FLAG]: staysHome },
      },
    });
    if (result.status !== 'saved') {
      getWorldFeedbackPresenter(scene).showGuidance('Could not save Luma’s choice. Try again.');
      return;
    }
    getWorldFeedbackPresenter(scene).showGuidance(
      staysHome ? 'Luma will wait here in her cosy corner.' : 'Luma is coming with you again!',
    );
  }

  private createActor(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Container {
    const glow = scene.add.circle(0, 0, 40, 0xffef9a, 0.17);
    const body = scene.textures.exists(LUMA_SPRITE_TEXTURE_KEY)
      ? scene.add.image(0, -10, LUMA_SPRITE_TEXTURE_KEY).setDisplaySize(76, 76)
      : scene.add.ellipse(0, 0, 65, 52, 0xcbb8eb).setStrokeStyle(2, 0x7a62a4, 0.75);
    const actor = scene.add
      .container(x, y, [glow, body])
      .setName('luma-valley-companion')
      .setDepth(worldDepthForY(y));
    if (!isReducedMotionEnabled()) {
      scene.tweens.add({
        targets: glow,
        alpha: 0.31,
        duration: 980,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.InOut',
      });
    }
    return actor;
  }

  private clear(): void {
    if (this.scene) {
      this.scene.events.off(Phaser.Scenes.Events.SHUTDOWN, this.clear, this);
      getSceneInteractionRegistry(this.scene).clearOwner(INTERACTION_OWNER);
    }
    if (this.actor?.active) {
      this.scene?.tweens.killTweensOf(this.actor.list);
      this.actor.destroy(true);
    }
    this.actor = null;
    this.scene = null;
  }
}
