import { LegacyNpcSpeech, npcFeedbackDuration } from '../audio/LegacyNpcSpeech';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { FIREFLY_GROVE_STEPS, FIREFLY_GROVE_WALK_THROUGH } from './WhisperingWoodsMap';
import { createWalkThroughDoorTarget } from '../interaction/createWalkThroughDoorTarget';
import { woodPiece, lamp, mushroom, sprig, groveArch } from './WoodsArt';
import Phaser from 'phaser';
import {
  FERN_FIREFLY_WAY_COMPLETE_FLAG,
  FIREFLY_GROVE_OPEN_FLAG,
  TINY_TRACKS_COMPLETE_FLAG,
  WOODS_LIGHT_TRAIL_FLAG,
} from '../../content/r6WhisperingWoodsDepthContent';
import {
  type AtmosphericTimeState,
  getBrowserAtmosphericTimeService,
} from '../atmosphere/AtmosphericTimeService';
import { getBrowserMagicalWeatherService } from '../atmosphere/MagicalWeatherService';
import type { InteractionActionKind, InteractionTarget } from '../interaction/InteractionTarget';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { getBrowserQuestEngine } from '../quests/browserQuestEngine';
import { getBrowserSaveService } from '../save/browserSaveService';
import { WoodsDepthStoryService } from '../story/WoodsDepthStoryService';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import { worldDepthForY } from './WorldDepth';

interface Point {
  x: number;
  y: number;
}

interface WoodsInteractionDefinition {
  id: string;
  label: string;
  actionLabel: string;
  actionKind: InteractionActionKind;
  position: Point;
  radius: number;
}

interface WoodsInteractionRuntime {
  definition: WoodsInteractionDefinition;
  container: Phaser.GameObjects.Container;
}

interface WoodsDepthState {
  scene: Phaser.Scene;
  interactions: WoodsInteractionRuntime[];
  feedback: Phaser.GameObjects.Text;
  persistent: Phaser.GameObjects.Container | null;
  signature: string;
}

const REGISTRY_OWNER = 'woods-depth';
const INTERACTIONS: readonly WoodsInteractionDefinition[] = [
  {
    id: 'fern-firefly-clue',
    label: 'Fern’s patient fireflies',
    actionLabel: 'Listen with Fern',
    actionKind: 'talk',
    position: { x: 2850, y: 1150 },
    radius: 130,
  },
  {
    id: 'firefly-grove',
    label: 'Firefly Grove',
    actionLabel: 'Check gate',
    actionKind: 'inspect',
    position: { x: 3130, y: 780 },
    radius: 160,
  },
  {
    id: 'fern-light-trail',
    label: 'Patient light trail',
    actionLabel: 'Follow',
    actionKind: 'interact',
    position: { x: 2860, y: 970 },
    radius: 145,
  },
  {
    id: 'mooncap-sequence',
    label: 'Mooncap Grove',
    actionLabel: 'Touch the mooncaps',
    actionKind: 'interact',
    position: { x: 1180, y: 620 },
    radius: 150,
  },
  {
    id: 'firefly-gather',
    label: 'Drifting fireflies',
    actionLabel: 'Stand quietly',
    actionKind: 'interact',
    position: { x: 2260, y: 820 },
    radius: 145,
  },
  {
    id: 'leaf-pile',
    label: 'Soft leaf pile',
    actionLabel: 'Rustle',
    actionKind: 'interact',
    position: { x: 1740, y: 1270 },
    radius: 145,
  },
  {
    id: 'tiny-tracks',
    label: 'Tiny mossy tracks',
    actionLabel: 'Inspect',
    actionKind: 'inspect',
    position: { x: 1030, y: 820 },
    radius: 145,
  },
  {
    id: 'hollow-log',
    label: 'Hollow mossy log',
    actionLabel: 'Peek inside',
    actionKind: 'inspect',
    position: { x: 1460, y: 760 },
    radius: 145,
  },
  {
    id: 'moss-tail',
    label: 'A leafy little rustle',
    actionLabel: 'Wait and watch',
    actionKind: 'inspect',
    position: { x: 1740, y: 720 },
    radius: 145,
  },
  {
    id: 'mushroom-ring',
    label: 'Mooncap Ring',
    actionLabel: 'Watch the ring',
    actionKind: 'inspect',
    position: { x: 2150, y: 1580 },
    radius: 155,
  },
  {
    id: 'hidden-leaf-path',
    label: 'Tidy fallen leaves',
    actionLabel: 'Follow the leaves',
    actionKind: 'interact',
    position: { x: 3100, y: 1800 },
    radius: 140,
  },
];

export class WoodsDepthWorldManager {
  private readonly saveService = getBrowserSaveService();
  private readonly story = new WoodsDepthStoryService(this.saveService, getBrowserQuestEngine());
  private readonly time = getBrowserAtmosphericTimeService(this.saveService);
  private readonly weather = getBrowserMagicalWeatherService(this.saveService);
  private state: WoodsDepthState | null = null;
  private readonly speech = new LegacyNpcSpeech();

  public constructor(private readonly game: Phaser.Game) {
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
    this.game.events.once(Phaser.Core.Events.DESTROY, () => {
      this.game.events.off(Phaser.Core.Events.POST_STEP, this.update, this);
      this.destroyState();
    });
  }

  private update(): void {
    const scene = this.game.scene.getScene('WhisperingWoodsScene');
    if (!scene?.scene.isActive()) {
      this.destroyState();
      return;
    }

    const state = this.ensureState(scene);
    this.speech.update(scene);
    this.syncPersistent(state);
  }

  private ensureState(scene: Phaser.Scene): WoodsDepthState {
    if (this.state?.scene === scene) {
      return this.state;
    }
    this.destroyState();
    const state: WoodsDepthState = {
      scene,
      interactions: [],
      feedback: scene.add
        .text(640, 116, '', {
          color: '#36564e',
          fontFamily: 'system-ui, sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
          align: 'center',
          wordWrap: { width: 780 },
          backgroundColor: '#f2fff0f2',
          padding: { x: 17, y: 9 },
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(188)
        .setVisible(false),
      persistent: null,
      signature: '',
    };
    state.interactions = INTERACTIONS.map((definition) =>
      this.createInteraction(state, definition),
    );
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroyState, this);
    this.state = state;
    this.syncPersistent(state, true);
    return state;
  }

  private createInteraction(
    state: WoodsDepthState,
    definition: WoodsInteractionDefinition,
  ): WoodsInteractionRuntime {
    // Keep the published targets, but make each clue a physical part of the scene.
    const id = definition.id;
    const parts: Phaser.GameObjects.GameObject[] = [];
    if (id === 'tiny-tracks') {
      parts.push(
        woodPiece(state.scene, id, 0, 0, 153, 100, (p) => {
          for (let i = 0; i < 4; i++) {
            const x = 27 + i * 32,
              y = 70 - i * 10 + (i % 2 ? 6 : -6);
            p.oval(x, y, 10, 8, '#ffe4a6', '#573c37', 3, -0.45);
            for (let j = 0; j < 3; j++)
              p.oval(x - 2 + j * 7, y - 12 + j * 3, 3.5, 4.4, '#ffe4a6', '#573c37', 1.5, 0.45);
          }
        }),
      );
    } else if (
      id === 'fern-firefly-clue' ||
      id === 'firefly-gather' ||
      id === 'fern-light-trail' ||
      id === 'moss-tail'
    ) {
      parts.push(
        woodPiece(state.scene, id, 0, 0, 188, 142, (p) => {
          const fern = id === 'moss-tail' || id === 'fern-firefly-clue';
          if (fern) {
            p.oval(94, 105, 77, 15, '#0f373e70');
            for (let i = 0; i < 7; i++)
              sprig(p, 55 + i * 12, 104, 42 + 18 * Math.sin(i * 2), i * 0.31 - 1.35);
            if (id === 'moss-tail') {
              p.oval(96, 92, 21, 17, '#234445');
              for (const x of [88, 104]) p.oval(x, 90, 3, 4, '#ffef8b');
            } else lamp(p, 93, 83, 0.74);
          }
          for (let i = 0; i < 5; i++) {
            const x = 41 + i * 26,
              y = (fern ? 31 : 66) + Math.sin(i * 5) * 21;
            p.glow(x, y, 24, '#ffef7477');
            p.star(x, y, 7, '#fff6a7');
          }
        }),
      );
    } else if (id === 'leaf-pile' || id === 'hidden-leaf-path') {
      parts.push(
        woodPiece(state.scene, id, 0, 0, 186, 115, (p) => {
          const path = id === 'hidden-leaf-path';
          for (let i = 0; i < (path ? 7 : 20); i++) {
            const x = 26 + (path ? 21 * i : 67 + 57 * Math.sin(i * 1.92)),
              y = path ? 35 + i * 8 : 66 + 22 * Math.cos(i * 4);
            p.oval(
              x,
              y,
              19,
              9,
              ['#df8841', '#edbd54', '#ba5851'][i % 3],
              '#6c4635',
              2,
              ((i % 3) - 1) * 0.6,
            );
            p.line('#88543a', 1.8, x - 16, y - ((i % 3) - 1) * 9, x + 12, y + ((i % 3) - 1) * 7);
          }
        }),
      );
    }
    const container = state.scene.add
      .container(definition.position.x, definition.position.y, parts)
      .setName(`woods-depth:${definition.id}`)
      .setDepth(worldDepthForY(definition.position.y + 15, 0.35));
    return { definition, container };
  }

  private publishTargets(state: WoodsDepthState): void {
    const targets: InteractionTarget[] = state.interactions.map(({ definition, container }) => {
      if (definition.id === 'firefly-grove' && this.story.isGroveOpen()) {
        return createWalkThroughDoorTarget({
          id: `interaction:woods-depth:${definition.id}`,
          label: definition.label,
          actionLabel: 'Go inside',
          position: FIREFLY_GROVE_WALK_THROUGH,
          directArea: { width: 205, height: 210, offsetY: -130 },
          priority: 20,
          visible: () => container.active,
          result: { type: 'callback', activate: () => this.activate(state, definition) },
        });
      }
      return {
        id: `interaction:woods-depth:${definition.id}`,
        label: definition.label,
        actionLabel: definition.actionLabel,
        actionKind: definition.actionKind,
        position: definition.position,
        // This is a lantern in the ferns. Fern herself keeps her separate Talk target.
        ...(definition.id === 'fern-firefly-clue' ? { blocksMovement: false } : {}),
        ...(definition.id === 'firefly-grove' ? { approachPosition: FIREFLY_GROVE_STEPS } : {}),
        interactionRadius: definition.radius,
        directArea:
          definition.id === 'firefly-grove'
            ? { width: 205, height: 210, offsetY: -60 }
            : definition.id === 'mooncap-sequence'
              ? { width: 226, height: 120 }
              : definition.id === 'mushroom-ring'
                ? { width: 247, height: 140 }
                : definition.id === 'hollow-log'
                  ? { width: 191, height: 113 }
                  : { width: 141, height: 112 },
        priority:
          definition.actionKind === 'talk' ? 30 : definition.actionKind === 'enter' ? 20 : 12,
        visible: () => container.active,
        result: { type: 'callback', activate: () => this.activate(state, definition) },
      };
    });
    getSceneInteractionRegistry(state.scene).replaceOwnerTargets(REGISTRY_OWNER, targets);
  }

  // Local responses keep the action under the fingertip. The same lights
  // appear together without a sweep when reduced motion is enabled.
  private twinkle(scene: Phaser.Scene, points: readonly number[][]) {
    const still = isReducedMotionEnabled();
    points.forEach(([x, y], i) => {
      const star = woodPiece(
        scene,
        'response',
        x,
        y,
        128,
        122,
        (p) => {
          p.glow(64, 61, 61, '#fff16de6');
          p.star(64, 61, 20, '#fffdee');
          p.star(88, 44, 7);
        },
        55,
      )
        .setVisible(still)
        .setName('woods-depth:response-' + i);
      scene.tweens.add({
        targets: star,
        alpha: 0,
        y: still ? y : y - 32,
        duration: still ? 980 : 850,
        delay: still ? 0 : i * 158,
        onStart: () => star.setVisible(true),
        onComplete: () => star.destroy(),
      });
    });
  }

  private activate(state: WoodsDepthState, definition: WoodsInteractionDefinition): void {
    switch (definition.id) {
      case 'fern-firefly-clue': {
        const result = this.story.talkToFern();
        this.showFeedback(state, result.message, 'resident:fern');
        this.syncPersistent(state, true);
        return;
      }
      case 'firefly-grove':
        if (this.story.isGroveOpen()) {
          state.scene.scene.start('FireflyGroveScene');
        } else {
          this.showFeedback(
            state,
            'A close row of ferns hides a narrow way east. Fern keeps watching the fireflies beside it. Talk to Fern at Lantern Clearing, or choose Listen with Fern.',
          );
        }
        return;
      case 'fern-light-trail':
        this.activateLightTrail(state);
        return;
      case 'mooncap-sequence':
        this.twinkle(state.scene, [
          [1100, 558],
          [1160, 611],
          [1230, 565],
          [1280, 632],
        ]);
        this.showFeedback(
          state,
          'One mooncap glows, then the next, then the next. The last one waits until you stop moving before it lights. 🍄✨',
        );
        return;
      case 'firefly-gather':
        this.twinkle(state.scene, [
          [2210, 788],
          [2260, 760],
          [2310, 788],
        ]);
        this.showFeedback(
          state,
          'You stand still. Three fireflies drift closer, circle your horn once, then float back to their friends. ✨',
        );
        return;
      case 'leaf-pile':
        this.rustle(state.scene);
        this.showFeedback(
          state,
          'Fwoosh! The leaves puff into the air and settle in completely different places. Nothing scary underneath—just one surprised beetle. 🍂',
        );
        return;
      case 'tiny-tracks':
        this.activateTinyTracks(state);
        return;
      case 'hollow-log':
        this.twinkle(state.scene, [[1525, 768]]);
        this.activateHollowLog(state);
        return;
      case 'moss-tail':
        this.activateMossTail(state);
        return;
      case 'mushroom-ring':
        this.activateMushroomRing(state);
        return;
      case 'hidden-leaf-path': {
        const fresh = this.story.discoverHiddenLeafPath();
        this.showFeedback(
          state,
          fresh
            ? 'The tidy leaves point along a soft little side path and back towards the old trees. A hidden route! 🍂✨'
            : 'The Hidden Leaf Path is still here, soft underhoof and much easier to recognise now.',
        );
        this.syncPersistent(state, true);
        return;
      }
    }
  }

  private rustle(scene: Phaser.Scene) {
    const still = isReducedMotionEnabled();
    const bug = woodPiece(
      scene,
      'beetle',
      1740,
      1272,
      56,
      48,
      (p) => {
        p.oval(39, 22, 9, 9, '#3f2245');
        p.oval(24, 24, 15, 12, '#fa784c', '#4a233e', 3);
        p.line('#4a233e', 2, 10, 24, 37, 24);
        for (const y of [19, 29]) for (const x of [18, 28]) p.oval(x, y, 2, 2, '#4a233e');
        p.oval(42, 20, 2, 2, '#ffefa4');
      },
      54,
    );
    scene.tweens.add({
      targets: bug,
      x: still ? 1740 : 1822,
      delay: 600,
      duration: 1110,
      alpha: 0,
      onComplete: () => bug.destroy(),
    });
    if (still) return;
    for (let i = 0; i < 9; i++) {
      const leaf = woodPiece(
        scene,
        'leaf',
        1740 + (i - 4) * 12,
        1270,
        52,
        39,
        (p) => {
          p.oval(26, 20, 18, 10, '#fda552', '#754237', 2);
          p.line('#754237', 2, 7, 20, 44, 20);
        },
        53,
      );
      scene.tweens.add({
        targets: leaf,
        angle: i * 70,
        y: 1170 + Math.sin(i) * 38,
        delay: i * 45,
        yoyo: true,
        duration: 400,
        ease: 'Sine.Out',
        onComplete: () => leaf.destroy(),
      });
    }
  }
  private activateLightTrail(state: WoodsDepthState): void {
    if (this.story.followFernLightTrail()) {
      this.twinkle(state.scene, [
        [2860, 970],
        [2930, 930],
        [3010, 905],
        [3080, 885],
        [3130, 783],
      ]);
      getWorldFeedbackPresenter(state.scene).showGuidance(
        'The fireflies lead east to Firefly Grove. Go inside and touch the bark of the old tree. 🌟',
      );
      return;
    }
    this.showFeedback(
      state,
      this.story.isFernStoryComplete()
        ? 'The permanent trail twinkles in the same calm order, making the Grove easy to find again.'
        : 'A few fireflies hover here, but Fern has not explained which lights to follow yet.',
    );
  }

  private activateTinyTracks(state: WoodsDepthState): void {
    if (this.story.beginTinyTracks()) {
      getWorldFeedbackPresenter(state.scene).showGuidance(
        'Tiny three-toed tracks vanish under a hollow log. Follow the tracks east and peek inside. 🐾',
      );
      return;
    }
    this.showFeedback(
      state,
      this.story.isTinyTracksComplete()
        ? 'The little tracks have returned, but today they loop around the log and disappear into the ferns.'
        : 'The tiny tracks still point towards the hollow mossy log.',
    );
  }

  private activateHollowLog(state: WoodsDepthState): void {
    if (this.story.inspectHollowLog()) {
      getWorldFeedbackPresenter(state.scene).showGuidance(
        'Two bright eyes blink inside the log. Look for the rustling ferns farther east along the path. 🪵👀',
      );
      return;
    }
    this.showFeedback(
      state,
      this.story.isTinyTracksComplete()
        ? 'The hollow log is quiet now except for one leaf moving when there is no wind.'
        : 'The log smells of moss and rain. Some tiny tracks nearby might explain the rustle.',
    );
  }

  private activateMossTail(state: WoodsDepthState): void {
    if (this.story.spotLittleMossTail()) {
      this.showFeedback(
        state,
        'There! A tiny leafy tail flicks out from the ferns and vanishes again. Shy, harmless and definitely real. 🌿✨',
      );
      return;
    }
    if (this.story.isTinyTracksComplete()) {
      this.showFeedback(
        state,
        'The ferns give one tiny rustle. Your shy moss-tail neighbour is still somewhere nearby.',
      );
      return;
    }
    getWorldFeedbackPresenter(state.scene).showGuidance(
      'The ferns move a little. Look for the tiny mossy tracks and peek in the hollow log first.',
    );
  }

  private activateMushroomRing(state: WoodsDepthState): void {
    const timeState = this.time.getState();
    const weatherState = this.weather.getState();
    const magical = this.isDark(timeState) || weatherState !== 'clear';
    if (!magical) {
      this.showFeedback(
        state,
        'A perfect circle of mooncaps sits quietly in the clear daylight. It feels as though they are waiting for a different kind of sky.',
      );
      return;
    }
    this.twinkle(
      state.scene,
      Array.from({ length: 7 }, (_, i) => {
        const a = (i * Math.PI * 2) / 7;
        return [2150 + 103 * Math.cos(a), 1540 + 58 * Math.sin(a)];
      }),
    );
    const fresh = this.story.discoverMushroomRing();
    this.showFeedback(
      state,
      fresh
        ? 'The Mooncap Ring wakes one mushroom at a time until the whole circle glows. A Woods secret! 🍄✨'
        : 'The Mooncap Ring repeats its slow circle of light, one mushroom politely waiting for the next.',
    );
  }

  private isDark(timeState: AtmosphericTimeState): boolean {
    return timeState === 'sunset' || timeState === 'night';
  }

  private syncPersistent(state: WoodsDepthState, force = false): void {
    const save = this.saveService.load() ?? this.saveService.createNewGame();
    const groveOpen = save.world.flags[FIREFLY_GROVE_OPEN_FLAG] === true;
    const lightTrail = save.world.flags[WOODS_LIGHT_TRAIL_FLAG] === true;
    const fernComplete = save.world.flags[FERN_FIREFLY_WAY_COMPLETE_FLAG] === true;
    const tracksComplete = save.world.flags[TINY_TRACKS_COMPLETE_FLAG] === true;
    const signature = [
      groveOpen ? 'open' : '',
      lightTrail ? 'trail' : '',
      fernComplete ? 'fern' : '',
      tracksComplete ? 'tracks' : '',
    ].join('|');
    if (!force && signature === state.signature) {
      return;
    }
    state.signature = signature;
    this.publishTargets(state);
    state.persistent?.destroy(true);
    const objects: Phaser.GameObjects.GameObject[] = [];
    this.addGroveEntrance(state.scene, objects, groveOpen);
    this.addMushroomRing(state.scene, objects);
    this.addHollowLog(state.scene, objects);
    if (lightTrail) {
      this.addLightTrail(state.scene, objects);
    }
    if (save.world.flags['flag:r5-woods-starwell-revealed'] === true) {
      objects.push(
        state.scene.add
          .text(2860, 1480, '✦ old secret path ✦', {
            color: '#cfe6bd',
            fontFamily: 'system-ui, sans-serif',
            fontSize: '14px',
            fontStyle: 'bold',
          })
          .setOrigin(0.5)
          .setDepth(8),
      );
    }
    state.persistent = state.scene.add
      .container(0, 0, objects)
      .setName('woods-depth:persistent-state')
      .setDepth(13);
  }

  private addGroveEntrance(
    scene: Phaser.Scene,
    objects: Phaser.GameObjects.GameObject[],
    open: boolean,
  ): void {
    objects.push(
      woodPiece(scene, open ? 'open-grove' : 'woven-grove', 3128, 690, 330, 284, (p) =>
        groveArch(p, open),
      ).setName('woods-depth:firefly-grove-entrance'),
    );
  }

  private addMushroomRing(scene: Phaser.Scene, objects: Phaser.GameObjects.GameObject[]): void {
    objects.push(
      woodPiece(scene, 'ring', 2150, 1554, 306, 226, (p) => {
        p.oval(153, 128, 112, 62, '#92fec71f', '#a1f3b78c', 3);
        for (let i = 0; i < 7; i++) {
          const a = (i * Math.PI * 2) / 7;
          mushroom(p, 153 + 103 * Math.cos(a), 135 + 58 * Math.sin(a), 0.81, i % 2);
        }
      }),
    );
  }

  private addHollowLog(scene: Phaser.Scene, objects: Phaser.GameObjects.GameObject[]): void {
    objects.push(
      woodPiece(scene, 'log', 1460, 753, 248, 160, (p) => {
        p.oval(125, 118, 108, 18, '#172c3870');
        p.path('M43 42 Q9 58 35 115 L187 133 L192 58Z', '#8b5139', '#452c37', 5);
        for (let i = 0; i < 3; i++)
          p.line(i % 2 ? '#5a3233' : '#d58745', 5, 43, 69 + i * 17, 161, 88 + i * 17);
        p.oval(190, 95, 35, 39, '#e8a55f', '#562e36', 5);
        p.oval(191, 96, 25, 30, '#955239', '#603639', 2);
        p.oval(191, 96, 19, 23, '#291f2c');
        p.path(
          'M25 73 Q36 27 68 45 Q101 32 147 56 Q177 41 184 69 L138 71 Q123 96 109 69 Q70 81 56 60Z',
          '#87c455',
          '#225f49',
          4,
        );
        mushroom(p, 108, 60, 0.62, 2);
        mushroom(p, 85, 57, 0.4, 2);
        sprig(p, 55, 126, 38, -1);
        p.flower(60, 119, 12, '#ffc889');
      }).setName('woods-depth:hollow-log-landmark'),
    );
  }

  private addLightTrail(scene: Phaser.Scene, objects: Phaser.GameObjects.GameObject[]): void {
    const points = [
      [2580, 850],
      [2700, 900],
      [2820, 940],
      [2940, 900],
      [3050, 835],
    ] as const;
    for (const [x, y] of points) {
      objects.push(
        woodPiece(scene, 'permanent-spark', x, y, 62, 62, (p) => {
          p.glow(31, 31, 31, '#ffe86ca8');
          p.star(31, 31, 11, '#fffcab');
        }),
      );
    }
  }

  private showFeedback(state: WoodsDepthState, message: string, speakerId?: string): void {
    if (speakerId) this.speech.show(state.scene, speakerId, message);
    else this.speech.cancel();
    const serial = ((state.feedback.getData('feedback-serial') as number | undefined) ?? 0) + 1;
    state.feedback.setData('feedback-serial', serial).setText(message).setVisible(true);
    state.scene.time.delayedCall(npcFeedbackDuration(message, speakerId), () => {
      if (state.feedback.active && state.feedback.getData('feedback-serial') === serial) {
        this.speech.cancel();
        state.feedback.setVisible(false);
      }
    });
  }

  private destroyState(): void {
    if (!this.state) {
      return;
    }
    this.speech.cancel();
    this.state.scene.events.off(Phaser.Scenes.Events.SHUTDOWN, this.destroyState, this);
    getSceneInteractionRegistry(this.state.scene).clearOwner(REGISTRY_OWNER);
    for (const runtime of this.state.interactions) {
      runtime.container.destroy(true);
    }
    this.state.persistent?.destroy(true);
    this.state.feedback.destroy();
    this.state = null;
  }
}

let browserWoodsDepthWorldManager: WoodsDepthWorldManager | null = null;

export function getWoodsDepthWorldManager(game: Phaser.Game): WoodsDepthWorldManager {
  browserWoodsDepthWorldManager ??= new WoodsDepthWorldManager(game);
  return browserWoodsDepthWorldManager;
}
