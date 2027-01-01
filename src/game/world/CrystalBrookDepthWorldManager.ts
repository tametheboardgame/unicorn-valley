import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { scenery } from './WorldScenery';
import Phaser from 'phaser';
import {
  ECHO_CRYSTAL_SONG_COMPLETE_FLAG,
  ECHO_CRYSTAL_SONG_QUEST_ID,
} from '../../content/r6CrystalBrookDepthContent';
import { gameEventBus } from '../events/GameEventBus';
import { getBrowserAtmosphericTimeService } from '../atmosphere/AtmosphericTimeService';
import { getBrowserMagicalWeatherService } from '../atmosphere/MagicalWeatherService';
import type { InteractionActionKind, InteractionTarget } from '../interaction/InteractionTarget';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { getWalkableWorldPlayer } from '../player/PlayerEntity';
import { launchMiniGame } from '../minigames/MiniGameLauncher';
import { getGrottoGateAccess } from '../minigames/crystalarium/CrystalariumGrottoGate';
import { getBrowserQuestEngine } from '../quests/browserQuestEngine';
import { getBrowserSaveService } from '../save/browserSaveService';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import { CrystalGrottoStoryService } from '../story/CrystalGrottoStoryService';
import {
  CRYSTAL_BROOK_GROTTO_THRESHOLD,
  CRYSTAL_BROOK_CRYSTALARIUM_NURSERY,
  CRYSTAL_BROOK_PEBBLE_STACK,
  BROOK_POOL_APPROACH,
  BROOK_NURSERY_APPROACH,
  CRYSTAL_BROOK_REFLECTION_POOL,
  CRYSTAL_BROOK_SHALLOW_RIPPLE,
  CRYSTAL_BROOK_SHELL_SPARKLE,
  CRYSTAL_BROOK_SINGING_CRYSTALS,
  CRYSTAL_BROOK_WATERFALL_MIST,
} from './CrystalBrookMap';
import { worldDepthForY } from './WorldDepth';
import {
  createCrystalBrookGrottoPresentation,
  drawGrottoThresholdSeal,
} from './CrystalGrottoEntranceArt';

interface Point {
  x: number;
  y: number;
}

interface BrookInteractionDefinition {
  id: string;
  label: string;
  actionLabel: string;
  actionKind: InteractionActionKind;
  position: Point;
  radius: number;
}

interface BrookInteractionRuntime {
  definition: BrookInteractionDefinition;
  container: Phaser.GameObjects.Container;
}

interface BrookDepthState {
  scene: Phaser.Scene;
  interactions: BrookInteractionRuntime[];
  persistent: Phaser.GameObjects.Container | null;
  entrance: Phaser.GameObjects.Container | null;
  cliff: Phaser.GameObjects.Graphics;
  signature: string;
  lastPersistentCheck: number;
  saveDirty: boolean;
}

const REGISTRY_OWNER = 'crystal-brook-depth';
const INTERACTIONS: readonly BrookInteractionDefinition[] = [
  {
    id: 'crystalarium-nursery',
    label: 'Crystalarium Nursery',
    actionLabel: 'Play Crystalarium',
    actionKind: 'interact',
    position: CRYSTAL_BROOK_CRYSTALARIUM_NURSERY,
    radius: 160,
  },
  {
    id: 'crystal-grotto',
    label: 'Crystal Grotto',
    actionLabel: 'Listen at the sealed arch',
    actionKind: 'enter',
    position: CRYSTAL_BROOK_GROTTO_THRESHOLD.position,
    radius: 155,
  },
  {
    id: 'waterfall-mist',
    label: 'Waterfall Mist',
    actionLabel: 'Step into the mist',
    actionKind: 'interact',
    position: CRYSTAL_BROOK_WATERFALL_MIST,
    radius: 145,
  },
  {
    id: 'reflection-pool',
    label: 'Reflection Pool',
    actionLabel: 'Look into the water',
    actionKind: 'inspect',
    position: CRYSTAL_BROOK_REFLECTION_POOL,
    radius: 120,
  },
  {
    id: 'shallow-ripple',
    label: 'Shallow Brook',
    actionLabel: 'Splash',
    actionKind: 'interact',
    position: CRYSTAL_BROOK_SHALLOW_RIPPLE,
    radius: 145,
  },
  {
    id: 'singing-crystals',
    label: 'River crystal cluster',
    actionLabel: 'Tap a crystal',
    actionKind: 'interact',
    position: CRYSTAL_BROOK_SINGING_CRYSTALS,
    radius: 145,
  },
  {
    id: 'shell-sparkle',
    label: 'Shell-sparkle bank',
    actionLabel: 'Search',
    actionKind: 'inspect',
    position: CRYSTAL_BROOK_SHELL_SPARKLE,
    radius: 145,
  },
  {
    id: 'pebble-stack',
    label: 'Flat pebble pile',
    actionLabel: 'Stack',
    actionKind: 'interact',
    position: CRYSTAL_BROOK_PEBBLE_STACK,
    radius: 145,
  },
];

export class CrystalBrookDepthWorldManager {
  private readonly saveService = getBrowserSaveService();
  private readonly story = new CrystalGrottoStoryService(this.saveService, getBrowserQuestEngine());
  private readonly time = getBrowserAtmosphericTimeService(this.saveService);
  private readonly weather = getBrowserMagicalWeatherService(this.saveService);
  private state: BrookDepthState | null = null;

  public constructor(private readonly game: Phaser.Game) {
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
    const unsubscribe = gameEventBus.on('SAVE_COMPLETED', () => {
      if (this.state) this.state.saveDirty = true;
    });
    this.game.events.once(Phaser.Core.Events.DESTROY, () => {
      unsubscribe();
      this.game.events.off(Phaser.Core.Events.POST_STEP, this.update, this);
      this.destroyState();
    });
  }

  private update(): void {
    const scene = this.game.scene.getScene('CrystalBrookScene');
    if (!scene?.scene.isActive()) {
      this.destroyState();
      return;
    }

    const state = this.ensureState(scene);
    // Saved progression is applied on the next step; the bounded fallback also
    // observes a storage change from another tab without repeatedly decoding
    // the same persisted Adventure state and quest progress every render frame.
    const now = this.game.loop.time;
    if (
      state.saveDirty ||
      now - state.lastPersistentCheck >= 100 ||
      now < state.lastPersistentCheck
    ) {
      this.syncPersistent(state);
    }
  }

  private ensureState(scene: Phaser.Scene): BrookDepthState {
    if (this.state?.scene === scene) {
      return this.state;
    }
    this.destroyState();

    const state: BrookDepthState = {
      scene,
      interactions: [],
      persistent: null,
      entrance: null,
      cliff: createCrystalBrookGrottoPresentation(scene),
      signature: '',
      lastPersistentCheck: -Infinity,
      saveDirty: true,
    };
    state.interactions = INTERACTIONS.map((definition) =>
      this.createInteraction(state, definition),
    );
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroyState, this);
    this.state = state;
    this.publishTargets(state);
    this.syncPersistent(state, true);
    return state;
  }

  private createInteraction(
    state: BrookDepthState,
    definition: BrookInteractionDefinition,
  ): BrookInteractionRuntime {
    // Keep the registered action anchored to the actual object. A small in-world
    // reflection replaces the separate emoji while the prompt still names the action.
    const spark = scenery(state.scene, 'brook-art:clues')(
      'glint',
      0,
      -5,
      66,
      54,
      (p) => {
        p.glow(33, 27, 26, '#ffe88d88');
        p.star(31, 29, 9, '#fffad7');
        p.star(44, 17, 4, '#c2ffff');
      },
      0,
    );
    const container = state.scene.add
      .container(definition.position.x, definition.position.y, [spark])
      .setName('brook-depth:' + definition.id)
      .setDepth(worldDepthForY(definition.position.y + 15, 0.35));
    if (!isReducedMotionEnabled())
      state.scene.tweens.add({
        targets: spark,
        alpha: { from: 0.32, to: 0.97 },
        duration: 1080,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.InOut',
      });
    return { definition, container };
  }

  private publishTargets(state: BrookDepthState): void {
    const targets: InteractionTarget[] = state.interactions.map(({ definition, container }) => ({
      id: `interaction:brook-depth:${definition.id}`,
      label: definition.label,
      actionLabel:
        definition.id === 'crystal-grotto'
          ? this.story.isGrottoOpen()
            ? 'Go inside'
            : this.story.isOfferingReady()
              ? 'Make an offering'
              : 'Listen at the sealed arch'
          : definition.actionLabel,
      actionKind:
        definition.id === 'crystal-grotto' && !this.story.isGrottoOpen()
          ? 'interact'
          : definition.actionKind,
      position: definition.position,
      ...(definition.id === 'reflection-pool' && {
        approachPosition: BROOK_POOL_APPROACH,
        directArea: { width: 286, height: 135 },
      }),
      ...(definition.id === 'crystalarium-nursery' && {
        approachPosition: BROOK_NURSERY_APPROACH,
        directArea: { width: 252, height: 130, offsetY: -12 },
      }),
      // Tap the painted cascade, but walk to its west bank. A direct route
      // towards the centre ends inside the existing upstream collider.
      ...(definition.id === 'waterfall-mist'
        ? {
            approachPosition: {
              x: CRYSTAL_BROOK_WATERFALL_MIST.x - 98,
              y: CRYSTAL_BROOK_WATERFALL_MIST.y + 30,
            },
            directArea: { width: 198, height: 164, offsetY: -55 },
          }
        : {}),
      interactionRadius: definition.radius,
      priority: definition.actionKind === 'talk' ? 30 : definition.actionKind === 'enter' ? 20 : 12,
      visible: () => container.active,
      result: { type: 'callback', activate: () => this.activate(state, definition) },
    }));
    getSceneInteractionRegistry(state.scene).replaceOwnerTargets(REGISTRY_OWNER, targets);
  }

  private activate(state: BrookDepthState, definition: BrookInteractionDefinition): void {
    switch (definition.id) {
      case 'crystalarium-nursery':
        void launchMiniGame(state.scene, {
          gameId: 'crystalarium',
          variantId: 'resonance-patterns',
          source: 'world',
          worldContext: {
            locationId: 'crystal-brook',
            interactionId: 'crystalarium-nursery',
          },
        }).catch(() => {
          this.showFeedback(state, 'The crystal nursery is quiet for now. Try again.');
        });
        return;
      case 'crystal-grotto':
        if (this.story.isGrottoOpen()) {
          state.scene.scene.start('CrystalGrottoScene');
        } else if (this.story.isOfferingReady()) {
          void launchMiniGame(state.scene, {
            gameId: 'crystalarium',
            variantId: 'opening-melody',
            source: 'world',
            worldContext: {
              locationId: 'crystal-brook',
              interactionId: 'crystal-grotto',
              questContext: ECHO_CRYSTAL_SONG_QUEST_ID,
            },
          }).catch(() => {
            this.showFeedback(state, 'The crystals went quiet for a moment. Try again.');
          });
        } else {
          this.showFeedback(
            state,
            'The arch is sealed. Talk to Echo on the nearby path to learn about its crystal offering.',
          );
        }
        return;
      case 'waterfall-mist':
        this.activateWaterfall(state);
        return;
      case 'reflection-pool':
        this.activateReflectionPool(state);
        return;
      case 'shallow-ripple': {
        state.scene.cameras.main.flash(70, 196, 241, 246, false);
        // Pick the free bank once. The presenter floats the panel above its
        // anchor, so allow room for the horn and name on a southern approach.
        const { x, y } = definition.position;
        const hooves = getWalkableWorldPlayer(state.scene)?.sprite.y ?? y;
        const bank = hooves < y + 36 ? y + 180 : y - 72;
        getWorldFeedbackPresenter(state.scene).showReaction(
          'Splish! Follow the pale stones through the shallows to find little treasures.',
          { x, y: bank },
        );
        return;
      }
      case 'singing-crystals':
        state.scene.cameras.main.flash(75, 211, 248, 255, false);
        this.showFeedback(
          state,
          'Ping… pong… ting! These river crystals chime together. Echo’s song uses the numbered crystals inside the Grotto. 🔷',
        );
        return;
      case 'shell-sparkle':
        this.showFeedback(
          state,
          'A shell flashes under a smooth stone, then the water rolls it gently back into place. Not every shiny thing needs collecting. 🐚',
        );
        return;
      case 'pebble-stack':
        state.scene.cameras.main.shake(90, 0.0015);
        this.showFeedback(
          state,
          'One, two, three… wobble… four! The tiny pebble tower stays up. For now. 🪨',
        );
        return;
    }
  }

  private activateWaterfall(state: BrookDepthState): void {
    const specialLight = ['sunset', 'night'].includes(this.time.getState());
    const specialWeather = this.weather.getState() !== 'clear';
    if (!specialLight && !specialWeather) {
      this.showFeedback(
        state,
        'Cool mist drifts over the bank. Tiny drops glitter everywhere, as if they are waiting for different light.',
      );
      return;
    }
    const fresh = this.story.discoverWaterfallRainbow();
    const scene = state.scene;
    const key = 'brook-depth:mist-rainbow';
    if (!scene.children.getByName(key)) {
      const rainbow = scenery(scene, 'brook-art:clues')(
        'mist-bow',
        CRYSTAL_BROOK_WATERFALL_MIST.x - 50,
        CRYSTAL_BROOK_WATERFALL_MIST.y - 57,
        192,
        114,
        (p) => {
          const c = p.c;
          for (const [i, colour] of [
            '#ff8192',
            '#ffb868',
            '#fff6a6',
            '#7dffd8',
            '#88ceff',
            '#d8b2ff',
          ].entries()) {
            c.beginPath();
            c.arc(96, 92, 78 - i * 5, Math.PI, Math.PI * 2);
            c.lineWidth = 6;
            c.strokeStyle = colour;
            c.stroke();
          }
          for (const x of [29, 163]) {
            p.glow(x, 88, 25, '#fbffeebf');
            p.star(x, 89, 13);
          }
          p.star(61, 27, 8);
        },
        18,
      ).setName(key);
      if (!isReducedMotionEnabled())
        scene.tweens.add({ targets: rainbow, alpha: 0, delay: 2180, duration: 690 });
      scene.time.delayedCall(2880, () => rainbow.destroy());
    }
    this.showFeedback(
      state,
      fresh
        ? 'The mist catches the changed light and a tiny rainbow hangs above the bank without touching the ground. 🌈✨'
        : 'The little mist rainbow appears again, brighter at the edges and gone in a blink.',
    );
    if (!isReducedMotionEnabled()) state.scene.cameras.main.flash(100, 225, 248, 255, false);
  }

  private activateReflectionPool(state: BrookDepthState): void {
    const specialLight = ['sunset', 'night'].includes(this.time.getState());
    if (!specialLight) {
      this.showFeedback(
        state,
        'The pool is almost perfectly still. It reflects reeds, crystals and a patch of sky with suspicious neatness.',
      );
      return;
    }
    const fresh = this.story.discoverReflectionPool();
    this.showFeedback(
      state,
      fresh
        ? 'Tiny bright points appear in the still water. There are more reflected stars than there are stars overhead. ✨💧'
        : 'The extra reflected stars are still there, quietly refusing to explain themselves.',
    );
  }

  private syncPersistent(state: BrookDepthState, force = false): void {
    state.lastPersistentCheck = this.game.loop.time;
    state.saveDirty = false;
    const save = this.saveService.load() ?? this.saveService.createNewGame();
    const signature = [
      getGrottoGateAccess(save).unlocked ? 'open' : '',
      this.story.isOfferingReady() ? 'ready' : '',
      save.world.flags[ECHO_CRYSTAL_SONG_COMPLETE_FLAG] === true ? 'song' : '',
      Math.min(5, Math.floor((save.activities.crystalarium?.completed ?? 0) / 10)),
    ].join('|');
    if (!force && signature === state.signature) {
      return;
    }

    state.signature = signature;
    state.persistent?.destroy(true);
    const objects: Phaser.GameObjects.GameObject[] = [];
    state.entrance?.destroy(true);
    state.entrance = this.createGrottoEntrance(state.scene, this.story.isGrottoOpen());
    this.addNurseryRestoration(state.scene, objects, save.activities.crystalarium?.completed ?? 0);
    this.publishTargets(state);
    state.persistent = state.scene.add
      .container(0, 0, objects)
      .setName('brook-depth:persistent-state')
      .setDepth(12);
  }

  private createGrottoEntrance(scene: Phaser.Scene, open: boolean): Phaser.GameObjects.Container {
    const grotto = CRYSTAL_BROOK_GROTTO_THRESHOLD.position;
    const seal = scene.add
      .graphics()
      .setPosition(grotto.x, grotto.y)
      .setName(open ? 'brook-depth:grotto-open-portal' : 'brook-depth:grotto-sealed-resonance');
    drawGrottoThresholdSeal(seal, open);
    return scene.add
      .container(0, 0, [seal])
      .setName('brook-depth:crystal-grotto-entrance')
      .setDepth(worldDepthForY(grotto.y, -0.55));
  }

  private addNurseryRestoration(
    scene: Phaser.Scene,
    objects: Phaser.GameObjects.GameObject[],
    patternsCompleted: number,
  ): void {
    const { x, y } = CRYSTAL_BROOK_CRYSTALARIUM_NURSERY;
    const chapters = Math.min(5, Math.floor(patternsCompleted / 10));
    const garden = scene.add.graphics().setName('brook-depth:crystalarium-garden');
    garden.fillStyle(0x375c7e, 0.42);
    garden.fillEllipse(x, y - 6, 140, 54);
    const colours = [0x568acc, 0x66d5ba, 0xb99aeb, 0xffdba4, 0xd8fff5];
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI + (Math.PI * i) / 4;
      const px = x + Math.cos(angle) * 52;
      const py = y + Math.sin(angle) * 32 - 17;
      const grown = i < chapters;
      garden.fillStyle(colours[i], grown ? 0.9 : 0.3);
      garden.fillTriangle(px, py - (grown ? 45 : 18), px - 13, py + 9, px + 13, py + 9);
      garden.lineStyle(2, grown ? 0xf0f9ff : 0x89a9c4, grown ? 0.85 : 0.3);
      garden.strokeTriangle(px, py - (grown ? 45 : 18), px - 13, py + 9, px + 13, py + 9);
    }
    objects.push(garden);
    if (chapters > 0) {
      objects.push(
        scene.add
          .text(x, y - 96, '✦ ' + chapters + ' / 5 restored ✦', {
            fontFamily: 'system-ui, sans-serif',
            fontSize: '16px',
            color: '#e5faff',
            backgroundColor: '#294d70dd',
            padding: { x: 7, y: 3 },
          })
          .setOrigin(0.5)
          .setName('brook-depth:crystalarium-restoration-label'),
      );
    }
  }

  private showFeedback(state: BrookDepthState, message: string): void {
    getWorldFeedbackPresenter(state.scene).showGuidance(message);
  }

  private destroyState(): void {
    if (!this.state) {
      return;
    }
    this.state.scene.events.off(Phaser.Scenes.Events.SHUTDOWN, this.destroyState, this);
    getSceneInteractionRegistry(this.state.scene).clearOwner(REGISTRY_OWNER);
    for (const runtime of this.state.interactions) {
      runtime.container.destroy(true);
    }
    this.state.persistent?.destroy(true);
    this.state.entrance?.destroy(true);
    this.state.cliff.destroy();
    this.state = null;
  }
}

let browserCrystalBrookDepthWorldManager: CrystalBrookDepthWorldManager | null = null;

export function getCrystalBrookDepthWorldManager(game: Phaser.Game): CrystalBrookDepthWorldManager {
  browserCrystalBrookDepthWorldManager ??= new CrystalBrookDepthWorldManager(game);
  return browserCrystalBrookDepthWorldManager;
}

export function getCrystalBrookDepthQuestId(): string {
  return ECHO_CRYSTAL_SONG_QUEST_ID;
}
