import { withDedicatedInteractionAudio } from '../audio/SemanticSfx';
import { meadowPicture, meadowMotion } from './MeadowArt';
import { bindAmbientMotion, butterflyMotionPose } from './AmbientWorldMotion';
import Phaser from 'phaser';
import {
  BREEZE_WINDMILL_QUEST_ID,
  MEADOW_FLOWER_CIRCLE_DISCOVERY_ID,
  MEADOW_FLOWER_CIRCLE_REVEALED_FLAG,
  WINDMILL_LOOKOUT_OPEN_FLAG,
} from '../../content/r6MeadowRunContent';
import { getBrowserAtmosphericTimeService } from '../atmosphere/AtmosphericTimeService';
import { getBrowserMagicalWeatherService } from '../atmosphere/MagicalWeatherService';
import { DiscoveryService } from '../discovery/DiscoveryService';
import type { InteractionActionKind, InteractionTarget } from '../interaction/InteractionTarget';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { getBrowserQuestEngine } from '../quests/browserQuestEngine';
import { getBrowserSaveService } from '../save/browserSaveService';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { launchMiniGame } from '../minigames/MiniGameLauncher';
import { MeadowWindmillStoryService } from '../story/MeadowWindmillStoryService';
import { RAINBOW_MEADOW_LAYOUT } from './RainbowMeadowMap';
import { worldDepthForY } from './WorldDepth';

interface Point {
  x: number;
  y: number;
}

interface MeadowInteractionDefinition {
  id: string;
  label: string;
  actionLabel: string;
  actionKind: InteractionActionKind;
  position: Point;
  radius: number;
}

interface MeadowInteractionRuntime {
  definition: MeadowInteractionDefinition;
  container: Phaser.GameObjects.Container;
}

interface MeadowDepthState {
  scene: Phaser.Scene;
  interactions: MeadowInteractionRuntime[];
  feedback: Phaser.GameObjects.Text;
  persistent: Phaser.GameObjects.GameObject[];
  signature: string;
}

const REGISTRY_OWNER = 'meadow-depth';
const FIXED_INTERACTIONS: readonly MeadowInteractionDefinition[] = [
  {
    id: 'windmill-story',
    label: 'Breeze’s wind ribbon',
    actionLabel: 'Look',
    actionKind: 'inspect',
    position: RAINBOW_MEADOW_LAYOUT.natureFeatures.windmill.storyPosition,
    radius: 112,
  },
  {
    id: 'windmill-bell',
    label: 'Windmill bell',
    actionLabel: 'Ring',
    actionKind: 'interact',
    position: RAINBOW_MEADOW_LAYOUT.natureFeatures.windmill.bellPosition,
    radius: 112,
  },
  {
    id: 'windmill-lookout',
    label: 'Windmill Lookout',
    actionLabel: 'Go up',
    actionKind: 'enter',
    position: RAINBOW_MEADOW_LAYOUT.natureFeatures.windmill.lookoutPosition,
    radius: 125,
  },
  {
    id: 'rainbow-pond',
    label: 'Rainbow Pond',
    actionLabel: 'Play Lily Pad Leap',
    actionKind: 'start',
    position: RAINBOW_MEADOW_LAYOUT.natureFeatures.pond.interactionPosition,
    radius: 130,
  },
  {
    id: 'picnic-hill',
    label: 'Picnic Hill',
    actionLabel: 'Sit and look',
    actionKind: 'interact',
    position: RAINBOW_MEADOW_LAYOUT.picnicHill.interactionPosition,
    radius: 150,
  },
  {
    id: 'petal-patch',
    label: 'Bouncy flower patch',
    actionLabel: 'Brush past',
    actionKind: 'interact',
    position: RAINBOW_MEADOW_LAYOUT.natureFeatures.petalPatch,
    radius: 70,
  },
  {
    id: 'flower-circle',
    label: 'Quiet flower circle',
    actionLabel: 'Look closely',
    actionKind: 'inspect',
    position: RAINBOW_MEADOW_LAYOUT.natureFeatures.flowerCircle,
    radius: 150,
  },
  {
    id: 'butterfly-parade',
    label: 'Meadow butterflies',
    actionLabel: 'Follow',
    actionKind: 'interact',
    position: RAINBOW_MEADOW_LAYOUT.natureFeatures.butterflyParade,
    radius: 70,
  },
];

export class MeadowDepthWorldManager {
  private readonly saveService = getBrowserSaveService();
  private readonly story = new MeadowWindmillStoryService(
    this.saveService,
    getBrowserQuestEngine(),
  );
  private readonly discoveries = new DiscoveryService(this.saveService);
  private readonly time = getBrowserAtmosphericTimeService(this.saveService);
  private readonly weather = getBrowserMagicalWeatherService(this.saveService);
  private state: MeadowDepthState | null = null;

  public constructor(private readonly game: Phaser.Game) {
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
    this.game.events.once(Phaser.Core.Events.DESTROY, () => {
      this.game.events.off(Phaser.Core.Events.POST_STEP, this.update, this);
      this.destroyState();
    });
  }

  private update(): void {
    const scene = this.game.scene.getScene('RainbowMeadowScene');
    if (!scene?.scene.isActive()) {
      this.destroyState();
      return;
    }

    const state = this.ensureState(scene);
    this.syncPersistent(state);
  }

  private ensureState(scene: Phaser.Scene): MeadowDepthState {
    if (this.state?.scene === scene) {
      return this.state;
    }
    this.destroyState();

    const state: MeadowDepthState = {
      scene,
      interactions: [],
      feedback: scene.add
        .text(640, 116, '', {
          color: '#574a61',
          fontFamily: 'system-ui, sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
          align: 'center',
          wordWrap: { width: 760 },
          backgroundColor: '#fff9eaf2',
          padding: { x: 17, y: 9 },
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(188)
        .setVisible(false),
      persistent: [],
      signature: '',
    };
    state.interactions = FIXED_INTERACTIONS.map((definition) =>
      this.createInteraction(state, definition),
    );
    this.state = state;
    this.publishTargets(state);
    this.syncPersistent(state, true);
    return state;
  }

  private createInteraction(
    state: MeadowDepthState,
    definition: MeadowInteractionDefinition,
  ): MeadowInteractionRuntime {
    // Keep interaction ownership independent from presentation. H4.8 deliberately removes
    // permanent hotspot icons/glows; the shared contextual prompt appears only on approach.
    const container = state.scene.add
      .container(definition.position.x, definition.position.y)
      .setName(`meadow-depth:${definition.id}`)
      .setVisible(false);
    return { definition, container };
  }

  private publishTargets(state: MeadowDepthState): void {
    const targets: InteractionTarget[] = state.interactions.map(({ definition, container }) => ({
      id: `interaction:meadow-depth:${definition.id}`,
      label: definition.label,
      actionLabel: definition.actionLabel,
      actionKind: definition.actionKind,
      position: definition.position,
      interactionRadius: definition.radius,
      ...(definition.id === 'windmill-lookout'
        ? {
            approachPosition: RAINBOW_MEADOW_LAYOUT.hubFeatures.windmillLookout.approach,
            directArea: { width: 128, height: 184, offsetY: -58 },
          }
        : definition.id === 'windmill-bell'
          ? {
              directArea: { width: 122, height: 126, offsetX: 18 },
            }
          : {}),
      ...(definition.id === 'windmill-lookout' &&
        this.story.isLookoutOpen() && {
          activationMode: 'walk-through' as const,
          doorDirection: 'up' as const,
          interactionRadius: 34,
          worldAffordance: false,
        }),
      ...(definition.id === 'windmill-lookout' &&
        !this.story.isLookoutOpen() && {
          actionKind: 'inspect' as const,
        }),
      priority: definition.actionKind === 'enter' ? 20 : 12,
      visible: () => container.active,
      result: { type: 'callback', activate: () => this.activate(state, definition) },
    }));
    getSceneInteractionRegistry(state.scene).replaceOwnerTargets(REGISTRY_OWNER, targets);
  }

  private activate(state: MeadowDepthState, definition: MeadowInteractionDefinition): void {
    switch (definition.id) {
      case 'windmill-story': {
        const result = this.story.talkToBreeze();
        this.showFeedback(state, result.message);
        this.syncPersistent(state, true);
        return;
      }
      case 'windmill-bell':
        this.activateWindmillBell(state);
        return;
      case 'windmill-lookout':
        if (this.story.isLookoutOpen()) {
          state.scene.scene.start('WindmillLookoutScene');
        } else {
          this.showFeedback(
            state,
            'Talk to Breeze by the ribbons, then ring the gold bell beside the mill.',
          );
        }
        return;
      case 'rainbow-pond':
        this.activatePond(state);
        return;
      case 'picnic-hill':
        this.showFeedback(
          state,
          'The little rise opens into a sheltered picnic meadow, with flowers around the edge and a clear view across Rainbow Meadow. 🧺',
        );
        return;
      case 'petal-patch':
        this.playPetalBurst(state.scene, definition.position);
        this.showFeedback(
          state,
          'A puff of soft petals jumps into the air, spins around your hooves, then settles back into the grass. 🌸',
        );
        return;
      case 'flower-circle':
        this.activateFlowerCircle(state);
        return;
      case 'butterfly-parade':
        this.activateButterflies(state);
        return;
    }
  }

  private activateWindmillBell(state: MeadowDepthState): void {
    if (withDedicatedInteractionAudio(() => this.story.ringWindmillBell())) {
      this.showFeedback(
        state,
        'Ting, ting, taaang! The side gate clicks open and the little steps to Windmill Lookout unfold from behind the tower. 🔔✨',
      );
      state.scene.cameras.main.flash(110, 255, 235, 170, false);
      this.syncPersistent(state, true);
      return;
    }

    const result = this.story.talkToBreeze();
    this.showFeedback(
      state,
      result.state === 'complete'
        ? 'The bell still answers the wind with the same three notes. Breeze gives it an approving nod.'
        : result.message,
    );
  }

  private activatePond(state: MeadowDepthState): void {
    const specialWeather = this.weather.getState() !== 'clear';
    const sunset = this.time.getState() === 'sunset';
    const showRainbowReflection = specialWeather || sunset;
    const discoveredReflection = showRainbowReflection
      ? this.story.discoverRainbowReflection()
      : false;

    if (discoveredReflection) {
      state.scene.cameras.main.flash(85, 205, 244, 255, false);
    }

    void launchMiniGame(state.scene, {
      gameId: MINI_GAME_IDS.pondLeap,
      source: 'world',
      worldContext: { interactionId: 'interaction:meadow-pond' },
      sceneData: { discoveredReflection: showRainbowReflection },
    });
  }

  private activateFlowerCircle(state: MeadowDepthState): void {
    const specialLight = ['sunset', 'night'].includes(this.time.getState());
    const specialWeather = this.weather.getState() !== 'clear';
    if (!specialLight && !specialWeather) {
      this.showFeedback(
        state,
        'The flowers make an almost-circle, but a few gaps are hard to see in the bright clear light. It feels like the sort of place that changes with the sky.',
      );
      return;
    }

    const fresh = this.story.revealFlowerCircle();
    this.showFeedback(
      state,
      fresh
        ? 'The changed light catches every tiny petal at once. A complete hidden flower circle appears in the grass and glows around you. 🌼✨'
        : 'The hidden flower circle brightens again. Once you know where it is, the Meadow cannot quite hide it.',
    );
    state.scene.cameras.main.flash(100, 255, 238, 174, false);
    this.syncPersistent(state, true);
  }

  private activateButterflies(state: MeadowDepthState): void {
    if (!this.discoveries.hasDiscovery(MEADOW_FLOWER_CIRCLE_DISCOVERY_ID)) {
      this.showFeedback(
        state,
        'Two butterflies drift towards the quieter grass, then double back as if waiting for the right moment.',
      );
      return;
    }

    const fresh = this.story.discoverButterflyParade();
    this.showFeedback(
      state,
      fresh
        ? 'The butterflies loop from the flower patch to the revealed circle in a tiny wobbly parade. Juniper would be delighted. 🦋'
        : 'The little butterfly parade is back. None of them seem to agree on who is leading.',
    );
  }

  private syncPersistent(state: MeadowDepthState, force = false): void {
    const save = this.saveService.load() ?? this.saveService.createNewGame();
    const signature = [
      save.world.flags[WINDMILL_LOOKOUT_OPEN_FLAG] === true ? 'lookout' : '',
      save.world.flags[MEADOW_FLOWER_CIRCLE_REVEALED_FLAG] === true ? 'circle' : '',
      this.story.isStoryComplete() ? 'windmill-complete' : '',
    ].join('|');
    if (!force && signature === state.signature) {
      return;
    }

    state.signature = signature;
    this.publishTargets(state);
    for (const object of state.persistent) {
      object.destroy();
    }
    const objects: Phaser.GameObjects.GameObject[] = [];
    this.addWindmillVisual(state.scene, objects, this.story.isLookoutOpen());
    this.addFlowerCircleVisual(
      state.scene,
      objects,
      save.world.flags[MEADOW_FLOWER_CIRCLE_REVEALED_FLAG] === true,
    );
    this.addPetalPatchVisual(state.scene, objects);
    this.addButterflyParadeVisual(state.scene, objects);
    state.persistent = objects;
  }

  private addWindmillVisual(
    scene: Phaser.Scene,
    objects: Phaser.GameObjects.GameObject[],
    open: boolean,
  ): void {
    const windmill = RAINBOW_MEADOW_LAYOUT.natureFeatures.windmill;
    const { x, y } = windmill.position;

    const shadow = scene.add
      .ellipse(x, y + 136, 250, 68, 0x587f5d, 0.2)
      .setDepth(2.6)
      .setName('meadow-depth:windmill-ground-shadow');
    objects.push(shadow);

    const tower = meadowPicture(scene, x, y, 'tower')
      .setOrigin(0.5, 160 / 300)
      .setDepth(worldDepthForY(y + 126, 0.12))
      .setName('meadow-depth:windmill-landmark');
    const sails = meadowPicture(scene, x, y - 58, 'sails')
      .setDepth(worldDepthForY(y + 126, 0.52))
      .setName('meadow-depth:windmill-sails');
    meadowMotion(
      sails,
      scene.tweens.add({
        targets: sails,
        rotation: Math.PI * 2,
        duration: 26000,
        repeat: -1,
        ease: 'Linear',
      }),
    );
    objects.push(tower, sails);

    const signDepth = worldDepthForY(y + 104, 0.46);
    const signArm = scene.add
      .rectangle(x + 72, y + 44, 74, 9, 0x765442, 1)
      .setOrigin(0, 0.5)
      .setDepth(signDepth);
    const signHanger = scene.add.rectangle(x + 130, y + 57, 5, 34, 0x765442, 1).setDepth(signDepth);
    const signBoard = meadowPicture(scene, x + 130, y + 84, 'lookout')
      .setDepth(signDepth + 0.02)
      .setName('meadow-depth:windmill-lookout-sign');
    const signText = scene.add
      .text(x + 130, y + 84, 'LOOKOUT', {
        color: '#fff0cf',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(signDepth + 0.04)
      .setName('meadow-depth:windmill-lookout-sign-text');
    objects.push(signArm, signHanger, signBoard, signText);

    const bellPosition = windmill.bellPosition;
    const bell = meadowPicture(scene, bellPosition.x, bellPosition.y - 5, 'bell')
      .setOrigin(28 / 86, 42 / 78)
      .setFlipX(true)
      .setDepth(worldDepthForY(bellPosition.y, 0.08))
      .setName('meadow-depth:windmill-bell-physical');
    const ribbonPosition = windmill.storyPosition;
    const fence = meadowPicture(scene, ribbonPosition.x, ribbonPosition.y, 'fence')
      .setOrigin(0.5, 62 / 112)
      .setDepth(worldDepthForY(ribbonPosition.y, -0.08))
      .setName('meadow-depth:wind-ribbon-fence');
    const base = meadowPicture(scene, x, y + 100, 'mill-base')
      .setOrigin(0.5, 0)
      .setDepth(3.05)
      .setName('meadow-depth:windmill-base-details');
    objects.push(bell, fence, base);
    for (let index = 0; index < 3; index++) {
      const knot = meadowPicture(
        scene,
        ribbonPosition.x - 28 + index * 30,
        ribbonPosition.y - 12,
        'knot-' + index,
      )
        .setName(index === 0 ? 'meadow-depth:wind-ribbon-physical' : '')
        .setDepth(worldDepthForY(ribbonPosition.y, 0.02));
      objects.push(knot);
    }

    if (open) {
      const approach = RAINBOW_MEADOW_LAYOUT.hubFeatures.windmillLookout.approach;
      const doorTarget = windmill.lookoutPosition;
      for (let index = 0; index < 4; index += 1) {
        const progress = (index + 1) / 5;
        const stepX = Phaser.Math.Linear(approach.x, doorTarget.x, progress);
        const stepY = Phaser.Math.Linear(approach.y, doorTarget.y, progress);
        const step = meadowPicture(scene, stepX, stepY, 'step')
          .setScale(1 - index * 0.055)
          .setDepth(3.1 + (3 - index) * 0.01)
          .setName(index === 0 ? 'meadow-depth:windmill-open-path' : '');
        objects.push(step);
      }
    }
  }

  private addFlowerCircleVisual(
    scene: Phaser.Scene,
    objects: Phaser.GameObjects.GameObject[],
    revealed: boolean,
  ): void {
    const centre = RAINBOW_MEADOW_LAYOUT.natureFeatures.flowerCircle;
    for (let index = 0; index < 10; index += 1) {
      const angle = (Math.PI * 2 * index) / 10;
      const flowerX = centre.x + Math.cos(angle) * 95;
      const flowerY = centre.y + Math.sin(angle) * 58;
      objects.push(
        meadowPicture(scene, flowerX, flowerY, 'blossom-' + (index % 5))
          .setAlpha(revealed ? 1 : 0.34)
          .setScale(0.82)
          .setDepth(worldDepthForY(flowerY, -0.25))
          .setName(index === 0 ? 'meadow-depth:flower-circle-physical' : ''),
      );
    }
  }

  private addPetalPatchVisual(scene: Phaser.Scene, objects: Phaser.GameObjects.GameObject[]): void {
    const centre = RAINBOW_MEADOW_LAYOUT.natureFeatures.petalPatch;
    const offsets = [
      [-62, -28],
      [-18, -44],
      [36, -26],
      [-78, 18],
      [-26, 10],
      [30, 22],
      [70, 8],
      [4, 54],
    ] as const;

    offsets.forEach(([offsetX, offsetY], index) => {
      const flowerX = centre.x + offsetX;
      const flowerY = centre.y + offsetY;
      objects.push(
        meadowPicture(scene, flowerX, flowerY, 'blossom-' + (index % 4))
          .setScale(0.85 + 0.1 * (index % 3))
          .setDepth(worldDepthForY(flowerY, -0.18))
          .setName(index === 0 ? 'meadow-depth:petal-patch-physical' : ''),
      );
    });
  }

  private addButterflyParadeVisual(
    scene: Phaser.Scene,
    objects: Phaser.GameObjects.GameObject[],
  ): void {
    const centre = RAINBOW_MEADOW_LAYOUT.natureFeatures.butterflyParade;
    for (let index = 0; index < 5; index += 1) {
      const butterflyX = centre.x - 80 + index * 40;
      const butterflyY = centre.y + Math.sin(index * 1.4) * 28;
      const angle = 24 * Math.sin(index * 2 - 0.6);
      const butterfly = meadowPicture(scene, butterflyX, butterflyY, 'butterfly-' + index)
        .setAngle(angle)
        .setDepth(worldDepthForY(butterflyY, 0.06))
        .setName(
          index === 0
            ? 'meadow-depth:butterfly-parade-physical'
            : 'meadow-depth:butterfly-' + index,
        );
      bindAmbientMotion(
        scene,
        butterfly,
        {
          left: butterflyX - 65,
          right: butterflyX + 65,
          top: butterflyY - 55,
          bottom: butterflyY + 55,
        },
        (elapsed) => {
          const pose = butterflyMotionPose(elapsed, index);
          butterfly
            .setPosition(butterflyX + pose.x, butterflyY + pose.y)
            .setAngle(angle + pose.angle)
            .setScale(pose.wing, 1)
            .setDepth(worldDepthForY(butterflyY + pose.y, 0.06));
        },
        () =>
          butterfly
            .setPosition(butterflyX, butterflyY)
            .setAngle(angle)
            .setScale(1)
            .setDepth(worldDepthForY(butterflyY, 0.06)),
      );
      objects.push(butterfly);
    }
  }

  private playPetalBurst(scene: Phaser.Scene, position: Point): void {
    const colours = [0xf2a3c2, 0xffd978, 0x92cfe1, 0xc7a6e2];
    for (let index = 0; index < 8; index += 1) {
      const petal = scene.add
        .ellipse(position.x, position.y, 16, 9, colours[index % colours.length], 0.95)
        .setAngle(index * 37)
        .setDepth(20);
      const angle = (Math.PI * 2 * index) / 8;
      scene.tweens.add({
        targets: petal,
        x: position.x + Math.cos(angle) * 85,
        y: position.y + Math.sin(angle) * 55 - 20,
        angle: petal.angle + 120,
        alpha: 0,
        duration: 700,
        onComplete: () => petal.destroy(),
      });
    }
  }

  private showFeedback(state: MeadowDepthState, message: string): void {
    const serial = ((state.feedback.getData('feedback-serial') as number | undefined) ?? 0) + 1;
    state.feedback.setData('feedback-serial', serial).setText(message).setVisible(true);
    state.scene.time.delayedCall(3900, () => {
      if (state.feedback.active && state.feedback.getData('feedback-serial') === serial) {
        state.feedback.setVisible(false);
      }
    });
  }

  private destroyState(): void {
    if (!this.state) {
      return;
    }
    getSceneInteractionRegistry(this.state.scene).clearOwner(REGISTRY_OWNER);
    for (const runtime of this.state.interactions) {
      runtime.container.destroy(true);
    }
    for (const object of this.state.persistent) {
      object.destroy();
    }
    this.state.feedback.destroy();
    this.state = null;
  }
}

let browserMeadowDepthWorldManager: MeadowDepthWorldManager | null = null;

export function getMeadowDepthWorldManager(game: Phaser.Game): MeadowDepthWorldManager {
  browserMeadowDepthWorldManager ??= new MeadowDepthWorldManager(game);
  return browserMeadowDepthWorldManager;
}

export function getMeadowDepthQuestId(): string {
  return BREEZE_WINDMILL_QUEST_ID;
}
