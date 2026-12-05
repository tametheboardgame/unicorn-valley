import Phaser from 'phaser';
import type { SecretDiscoveryDefinition } from '../../content/r4Secrets';
import {
  BROOK_ECHO_TRAIL_REVEALED_FLAG,
  BROOK_SONG_RESTORED_FLAG,
  R5_CRYSTAL_BROOK_STORY_SECRETS,
  RIPPLE_CHARACTER_ID,
} from '../../content/r5CrystalBrookStory';
import { SecretDiscoveryService } from '../discovery/SecretDiscoveryService';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { createResidentAppearanceSprite } from '../population/SupportingResidentArt';
import { getBrowserSaveService } from '../save/browserSaveService';
import { createResidentNameTag } from '../ui/CharacterNameTag';
import { CRYSTAL_BROOK_MAP } from '../world/CrystalBrookMap';
import { worldDepthForY } from '../world/WorldDepth';
import { startRippleConversation } from './WorldStoryConversations';

const PRESENTATION_NAME = 'crystal-brook-story-presentation';
const FEEDBACK_NAME = 'crystal-brook-story-feedback';
const REGISTRY_OWNER = 'crystal-brook-story';

interface SecretMarker {
  definition: SecretDiscoveryDefinition;
  container: Phaser.GameObjects.Container;
}

interface BrookStoryState {
  scene: Phaser.Scene;
  ripple: Phaser.GameObjects.Container | null;
  markers: Map<SecretDiscoveryDefinition['id'], SecretMarker>;
  revealedPath: Phaser.GameObjects.Container | null;
  restoredSong: Phaser.GameObjects.Container | null;
}

function getRipplePosition(): { x: number; y: number } {
  const point = CRYSTAL_BROOK_MAP.npcVisitPoints.find(({ id }) => id === 'brook-overlook');
  if (!point) {
    throw new Error('Ripple requires the Crystal Brook overlook visit point.');
  }
  return point.position;
}

export class CrystalBrookStoryWorldManager {
  private readonly saveService = getBrowserSaveService();
  private readonly secretService = new SecretDiscoveryService(this.saveService);
  private state: BrookStoryState | null = null;

  public constructor(private readonly game: Phaser.Game) {
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
  }

  private update(): void {
    const scene = this.game.scene.getScene('CrystalBrookScene');
    if (!scene?.scene.isActive()) {
      this.clearState();
      return;
    }

    const state = this.ensureState(scene);
    this.refreshSecrets(state);
    this.refreshWorldState(state);
    this.syncInteractionTargets(state);
  }

  private ensureState(scene: Phaser.Scene): BrookStoryState {
    if (this.state?.scene === scene) {
      return this.state;
    }

    this.clearState();
    this.state = {
      scene,
      ripple: null,
      markers: new Map(),
      revealedPath: null,
      restoredSong: null,
    };
    this.createRipple(this.state);
    return this.state;
  }

  private createRipple(state: BrookStoryState): void {
    const position = getRipplePosition();
    // Ripple now uses the same production unicorn anatomy, pose and texture
    // pipeline as all supporting residents. No separate ellipse-body NPC.
    const ripple = createResidentAppearanceSprite(
      state.scene,
      'crystal-brook:ripple:idle',
      'crystal-brook:ripple:unicorn',
      {
        bodyColour: 'sky',
        eyeColour: 'aqua',
        maneStyle: 'swept',
        maneColour: 'aqua',
        tailStyle: 'swish',
        tailColour: 'ice',
        hornStyle: 'crystal',
        marking: 'sparkles',
        accessory: 'none',
      },
    );
    const shadow = state.scene.add.ellipse(0, 19, 125, 24, 0x486f65, 0.28);
    const shimmer = state.scene.add.ellipse(12, -20, 77, 62, 0xb5f8e9, 0.08);
    state.ripple = state.scene.add
      .container(position.x, position.y, [
        shadow,
        shimmer,
        ripple,
        createResidentNameTag(state.scene, 'Ripple', -ripple.displayHeight / 2 - 3, 0x91dde6),
      ])
      .setName(PRESENTATION_NAME)
      .setDepth(worldDepthForY(position.y, 0.46));

    state.scene.tweens.add({
      targets: shimmer,
      alpha: { from: 0.05, to: 0.2 },
      scale: { from: 0.96, to: 1.08 },
      duration: 1850,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
  }

  private refreshSecrets(state: BrookStoryState): void {
    const available = this.secretService.listAvailable(
      R5_CRYSTAL_BROOK_STORY_SECRETS,
      'CrystalBrookScene',
    );
    const availableIds = new Set(available.map(({ id }) => id));

    for (const [id, marker] of state.markers) {
      if (!availableIds.has(id) || !marker.container.active) {
        marker.container.destroy(true);
        state.markers.delete(id);
      }
    }

    for (const definition of available) {
      if (!state.markers.has(definition.id)) {
        state.markers.set(definition.id, this.createSecretMarker(state.scene, definition));
      }
    }
  }

  private createSecretMarker(
    scene: Phaser.Scene,
    definition: SecretDiscoveryDefinition,
  ): SecretMarker {
    const glow = scene.add.circle(0, 0, 26, 0xd9fbff, 0.13).setStrokeStyle(2, 0xffffff, 0.2);
    const icon = scene.add
      .text(0, 0, definition.pattern === 'hidden-path' ? '♫' : '♪', {
        color: definition.pattern === 'hidden-path' ? '#ffeaa1' : '#d9fbff',
        fontFamily: 'system-ui, sans-serif',
        fontSize: definition.pattern === 'hidden-path' ? '29px' : '23px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setAlpha(0.68);
    const container = scene.add
      .container(definition.position.x, definition.position.y, [glow, icon])
      .setName(PRESENTATION_NAME)
      .setDepth(19);

    scene.tweens.add({
      targets: [glow, icon],
      alpha: 1,
      scale: 1.16,
      duration: 930,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });

    return { definition, container };
  }

  private syncInteractionTargets(state: BrookStoryState): void {
    const targets: InteractionTarget[] = [];
    const ripplePosition = getRipplePosition();
    if (state.ripple?.active) {
      targets.push({
        id: 'interaction:crystal-brook-ripple',
        label: 'Ripple',
        actionLabel: 'Talk',
        actionKind: 'talk',
        position: ripplePosition,
        interactionRadius: 150,
        priority: 30,
        visible: () => state.ripple?.active === true,
        result: { type: 'callback', activate: () => this.openRippleStory(state.scene) },
      });
    }

    for (const marker of state.markers.values()) {
      const { definition } = marker;
      targets.push({
        id: `interaction:${definition.id}`,
        label: definition.label,
        actionLabel: 'Inspect',
        actionKind: 'inspect',
        position: definition.position,
        interactionRadius: definition.interactionRadius,
        priority: 20,
        visible: () => marker.container.active,
        result: { type: 'callback', activate: () => this.activateSecret(state, definition) },
      });
    }

    getSceneInteractionRegistry(state.scene).replaceOwnerTargets(REGISTRY_OWNER, targets);
  }

  private activateSecret(
    state: BrookStoryState | null,
    definition: SecretDiscoveryDefinition,
  ): void {
    if (!state?.scene.scene.isActive()) {
      return;
    }

    const result = this.secretService.discover(definition);
    if (result.status !== 'discovered') {
      return;
    }

    state.markers.get(definition.id)?.container.destroy(true);
    state.markers.delete(definition.id);
    this.showFeedback(state.scene, definition.feedback);
    this.refreshWorldState(state);
    this.syncInteractionTargets(state);
  }

  private refreshWorldState(state: BrookStoryState): void {
    const save = this.saveService.load();
    const showTrail = save?.world.flags[BROOK_ECHO_TRAIL_REVEALED_FLAG] === true;
    if (showTrail && !state.revealedPath?.active) {
      const song: SecretDiscoveryDefinition | undefined = R5_CRYSTAL_BROOK_STORY_SECRETS.find(
        ({ id }) => id === 'secret:brook-water-song',
      );
      const objects: Phaser.GameObjects.GameObject[] = [];
      for (const [index, point] of (song?.revealedPath ?? []).entries()) {
        objects.push(
          state.scene.add
            .text(point.x, point.y, index % 2 === 0 ? '♪' : '·', {
              color: index % 2 === 0 ? '#e8fbff' : '#fff0ad',
              fontFamily: 'system-ui, sans-serif',
              fontSize: index % 2 === 0 ? '20px' : '30px',
            })
            .setOrigin(0.5)
            .setDepth(8),
        );
      }
      state.revealedPath = state.scene.add.container(0, 0, objects).setName(PRESENTATION_NAME);
    }
    if (!showTrail) {
      state.revealedPath?.destroy(true);
      state.revealedPath = null;
    }

    const restored = save?.world.flags[BROOK_SONG_RESTORED_FLAG] === true;
    if (restored && !state.restoredSong?.active) {
      const notes = [
        { x: 1840, y: 1020, symbol: '♪' },
        { x: 2010, y: 1110, symbol: '♫' },
        { x: 2180, y: 1160, symbol: '♪' },
      ];
      const objects = notes.map(({ x, y, symbol }) =>
        state.scene.add
          .text(x, y, symbol, {
            color: '#eaffff',
            fontFamily: 'system-ui, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
          })
          .setOrigin(0.5)
          .setAlpha(0.75)
          .setDepth(7),
      );
      state.restoredSong = state.scene.add.container(0, 0, objects).setName(PRESENTATION_NAME);
      state.scene.tweens.add({
        targets: objects,
        y: '-=14',
        alpha: { from: 0.45, to: 1 },
        duration: 1250,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.InOut',
      });
    }
  }

  private openRippleStory(scene: Phaser.Scene): void {
    startRippleConversation(scene);
  }

  private showFeedback(scene: Phaser.Scene, message: string): void {
    scene.cameras.main.flash(180, 226, 255, 244, false);
    const panel = scene.add
      .text(640, 130, message, {
        color: '#3f6671',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '21px',
        fontStyle: 'bold',
        align: 'center',
        backgroundColor: '#f4fff1f2',
        padding: { x: 18, y: 12 },
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(140)
      .setName(FEEDBACK_NAME);
    scene.time.delayedCall(3600, () => panel.destroy());
  }

  private clearState(): void {
    if (!this.state) {
      return;
    }
    getSceneInteractionRegistry(this.state.scene).clearOwner(REGISTRY_OWNER);
    this.state.ripple?.destroy(true);
    for (const marker of this.state.markers.values()) {
      marker.container.destroy(true);
    }
    this.state.revealedPath?.destroy(true);
    this.state.restoredSong?.destroy(true);
    this.state = null;
  }
}

let browserCrystalBrookStoryWorldManager: CrystalBrookStoryWorldManager | null = null;

export function getCrystalBrookStoryWorldManager(game: Phaser.Game): CrystalBrookStoryWorldManager {
  browserCrystalBrookStoryWorldManager ??= new CrystalBrookStoryWorldManager(game);
  return browserCrystalBrookStoryWorldManager;
}

export { RIPPLE_CHARACTER_ID };
