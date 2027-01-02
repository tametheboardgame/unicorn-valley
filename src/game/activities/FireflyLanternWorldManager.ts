import { carvedPanel } from '../world/WorldScenery';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { woodPiece, sprig } from '../world/WoodsArt';
import Phaser from 'phaser';
import { getFireflyLanternProgress } from './FireflyLanternActivity';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { getBrowserSaveService } from '../save/browserSaveService';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { launchMiniGame } from '../minigames/MiniGameLauncher';
import { rememberWorldReturnState } from '../world/WorldArrivalState';
import { setWhisperingWoodsPlayerSpawn } from '../world/WhisperingWoodsMap';
import { WORLD_PLAYER_NAME } from '../world/WorldTraversalPolishManager';

const LANTERN_POSITION = { x: 2480, y: 760 } as const;
const PRESENTATION_NAME = 'firefly-lantern-world-presentation';
const REGISTRY_OWNER = 'firefly-lantern-world';

interface LanternState {
  scene: Phaser.Scene;
  container: Phaser.GameObjects.Container;
  status: Phaser.GameObjects.Text;
  light: Phaser.GameObjects.Rectangle;
  glow: Phaser.GameObjects.Arc;
  completionSignature: string;
}

function findPlayer(scene: Phaser.Scene): Phaser.Physics.Arcade.Sprite | null {
  const player = scene.children.getByName(WORLD_PLAYER_NAME);
  return player instanceof Phaser.Physics.Arcade.Sprite ? player : null;
}

export class FireflyLanternWorldManager {
  private readonly saveService = getBrowserSaveService();
  private state: LanternState | null = null;

  public constructor(private readonly game: Phaser.Game) {
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
  }

  private update(): void {
    const scene = this.game.scene.getScene('WhisperingWoodsScene');
    if (!scene?.scene.isActive()) {
      this.clearState();
      return;
    }

    const state = this.ensureState(scene);
    this.syncCompletionState(state);
  }

  private ensureState(scene: Phaser.Scene): LanternState {
    if (this.state?.scene === scene && this.state.container.active) {
      return this.state;
    }
    this.clearState();

    const frame = woodPiece(scene, 'lantern-post', 14, 27, 210, 216, (p) => {
      p.oval(93, 181, 77, 13, '#0a313d66');
      p.path(
        'M33 183 Q64 169 58 95 L54 33 Q69 16 84 35 L87 63 L137 63 L137 79 L88 79 Q84 163 110 180 L73 175Z',
        '#945137',
        '#472b34',
        5,
      );
      p.path('M69 163 Q86 126 67 76 L69 40 M85 104 L119 74', 'transparent', '#eca85c', 6);
      sprig(p, 48, 181, 38, -0.79);
      sprig(p, 84, 179, 51, 0.62);
      p.flower(91, 176, 11, '#ffa692');
      p.line('#edc981', 4, 124, 76, 124, 94);
      p.path('M96 94 L125 74 L154 94 L150 151 L125 169 L99 151Z', '#854238', '#ffcb7e', 5);
      p.glow(126, 128, 67, '#ffd76297');
    });
    const lanternGlow = scene.add.circle(35, 43, 56, 0xf7efa3, 0.14);
    const lantern = scene.add.rectangle(35, 43, 45, 55, 0x6d5d45, 1).setStrokeStyle(5, 0xd6c789, 1);
    const light = scene.add.rectangle(35, 43, 30, 42, 0xffed91, 0.88);
    const sparkle = woodPiece(scene, 'lantern-star', 35, 43, 65, 60, (p) => {
      p.glow(32, 30, 30, '#ffbe57a6');
      p.star(32, 30, 15, '#ffffdc');
    });
    // Hang the plaque from the crook. Leave the trail on the right
    // clear for Fern's horn and name when she pauses by the light.
    const plaque = woodPiece(scene, 'lantern-plaque', -45, -71, 282, 106, (p) => {
      p.box(154, 62, 19, 41, 5, '#9c5935', '#492832', 4);
      p.line('#f3b466', 3, 159, 72, 159, 100);
      carvedPanel(p, 8, 8, 266, 72);
      for (const x of [36, 246]) {
        p.glow(x, 32, 22, '#ffc34292');
        p.star(x, 31, 8, '#fff4a5');
      }
      p.line('#efc4678c', 1.5, 73, 45, 209, 45);
    });
    const label = scene.add
      .text(-45, -93, 'Firefly Lantern', {
        color: '#dcefd6',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    const status = scene.add
      .text(-45, -66, '', {
        color: '#eff7aa',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setName('firefly-lantern-world-status');
    const container = scene.add
      .container(LANTERN_POSITION.x, LANTERN_POSITION.y, [
        frame,
        lanternGlow,
        lantern,
        light,
        sparkle,
        plaque,
        label,
        status,
      ])
      .setName(PRESENTATION_NAME)
      .setDepth(18);

    for (const [index, [x, y]] of [
      [-45, 5],
      [95, -35],
      [115, 70],
    ].entries()) {
      const mote = scene.add.circle(x, y, 5, 0xfff2a1, 0.9);
      container.add(mote);
      if (!isReducedMotionEnabled())
        scene.tweens.add({
          targets: mote,
          x: x + (index % 2 === 0 ? 24 : -22),
          y: y - 26,
          alpha: { from: 0.35, to: 1 },
          duration: 950 + index * 170,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.InOut',
        });
    }

    if (!isReducedMotionEnabled())
      scene.tweens.add({
        targets: lanternGlow,
        alpha: { from: 0.08, to: 0.32 },
        scale: { from: 0.92, to: 1.12 },
        duration: 1150,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.InOut',
      });

    this.state = {
      scene,
      container,
      status,
      light,
      glow: lanternGlow,
      completionSignature: '',
    };
    getSceneInteractionRegistry(scene).replaceOwnerTargets(REGISTRY_OWNER, [
      {
        id: 'interaction:firefly-lantern',
        label: 'Firefly Lantern',
        actionLabel: 'Play',
        actionKind: 'start',
        position: LANTERN_POSITION,
        interactionRadius: 170,
        directArea: { width: 183, height: 210, offsetY: 12 },
        priority: 20,
        visible: () => container.active,
        result: { type: 'callback', activate: () => this.openActivity(scene) },
      },
    ]);
    this.syncCompletionState(this.state, true);
    return this.state;
  }

  private syncCompletionState(state: LanternState, force = false): void {
    const progress = getFireflyLanternProgress(this.saveService);
    const signature = `${progress.modesUnlocked}|${progress.endlessBest}`;
    if (!force && signature === state.completionSignature) {
      return;
    }
    state.completionSignature = signature;
    if (progress.modesUnlocked) {
      state.status.setText(
        progress.endlessBest > 0
          ? `Lantern Keeper glow • best endless ${progress.endlessBest}`
          : 'Lantern Keeper glow • extra games unlocked',
      );
      state.light.setFillStyle(0xfff3a8, 1);
      state.glow.setFillStyle(0xffef91, 0.24);
    } else {
      state.status.setText('Guide the golden lights home');
      state.light.setFillStyle(0xffed91, 0.88);
      state.glow.setFillStyle(0xf7efa3, 0.14);
    }
    state.status.setScale(Math.min(1, 232 / state.status.width));
  }

  private openActivity(scene: Phaser.Scene): void {
    if (!scene.scene.isActive()) {
      return;
    }
    const player = findPlayer(scene);
    if (player) {
      rememberWorldReturnState('WhisperingWoodsScene', player, setWhisperingWoodsPlayerSpawn);
    }
    void launchMiniGame(scene, {
      gameId: MINI_GAME_IDS.fireflyLantern,
      source: 'world',
      returnTarget: { sceneKey: 'WhisperingWoodsScene', mode: 'start' },
      worldContext: {
        locationId: 'whispering-woods',
        interactionId: 'interaction:firefly-lantern',
      },
    });
  }

  private clearState(): void {
    if (!this.state) {
      return;
    }
    getSceneInteractionRegistry(this.state.scene).clearOwner(REGISTRY_OWNER);
    if (this.state.container.active) {
      this.state.container.destroy(true);
    }
    this.state = null;
  }
}

let manager: FireflyLanternWorldManager | null = null;

export function getFireflyLanternWorldManager(game: Phaser.Game): FireflyLanternWorldManager {
  manager ??= new FireflyLanternWorldManager(game);
  return manager;
}
