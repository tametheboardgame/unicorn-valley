import Phaser from 'phaser';
import { NOVA_TUTORIAL_RACE_ID } from '../../content/r3RaceIds';
import { WHISPERING_WOODS_REGION_DISCOVERY_ID } from '../../content/r5WhisperingWoods';
import {
  MOONCAP_TRAIL_RACE_ID,
  PETAL_PARADE_RACE_ID,
  SHORELINE_SURGE_RACE_ID,
} from '../../content/r65RaceExpansion';
import { BEACH_RACE_ROUTE_READY_FLAG } from '../../content/r65StarlightBeach';
import { GAME_WIDTH } from '../config/gameConstants';
import { setInteractionModalActive } from '../interaction/InteractionModalState';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { getBrowserSaveService } from '../save/browserSaveService';
import { saveLocationCheckpoint } from '../save/saveLocationCheckpoint';
import type { SaveGame } from '../save/saveSchema';
import { ensureSceneRegistered } from '../scenes/SceneManifest';
import {
  CRYSTAL_CUP_HUB_LAYOUT,
  CRYSTAL_CUP_HUB_LOCATION_ID,
  setCrystalCupHubPlayerSpawn,
} from '../world/CrystalCupHubMap';
import {
  RAINBOW_RUN_CLUBHOUSE,
  RAINBOW_RUN_CLUBHOUSE_DATA,
  RAINBOW_RUN_HUB_LAYOUT,
  RAINBOW_RUN_HUB_LOCATION_ID,
  setRainbowRunHubPlayerSpawn,
} from '../world/RainbowRunHubMap';
import {
  STARLIGHT_BEACH_LOCATION_ID,
  setStarlightBeachPlayerSpawn,
} from '../world/StarlightBeachMap';
import {
  setWhisperingWoodsPlayerSpawn,
  WHISPERING_WOODS_LOCATION_ID,
} from '../world/WhisperingWoodsMap';
import { setWorldArrivalFacing } from '../world/WorldArrivalState';
import { WORLD_SORTABLE_DEPTH_FLOOR, worldDepthForY } from '../world/WorldDepth';
import { WORLD_PLAYER_NAME } from '../world/WorldTraversalPolishManager';
import { createR65RacePresentation, isR65ExpandedRace } from './R65RacePresentation';
import { createRainbowCupOverlay } from './R65RainbowCupOverlay';
import { getActiveRaceCourse } from './RaceCourse';
import { createRaceCourseGate } from './RaceCourseGateArt';
import {
  isMeadowCupQualified,
  RACE_HUB_CUPS,
  type RaceHubCup,
  RIDER_CUP_EVENT_IDS,
} from './RaceHubCups';
import { createRacePlate } from './RaceInterface';
import { launchRainbowRunRace } from './RaceMiniGameAdapter';
import {
  getNovaRaceClue,
  getPetalParadeUnlockState,
  isSunriseSprintUnlocked,
} from './RaceProgression';
import type { RaceReturnSceneKey } from './RaceReturnContext';
import { RIDER_TRAILS, type RiderTrailKey } from './RiderTrialRun';

type WorldSceneKey = RaceReturnSceneKey;
type RaceLaunchMode = 'direct' | 'cup';

interface Point {
  x: number;
  y: number;
}

interface RaceEntryDefinition {
  id: string;
  sceneKey: WorldSceneKey;
  label: string;
  actionLabel: string;
  icon: string;
  position: Point;
  radius: number;
  courseId?: string;
  cup?: RaceHubCup;
  gateAccent?: number;
  riderTrail?: RiderTrailKey;
  clubhouse?: boolean;
}

interface RaceEntryRuntime {
  definition: RaceEntryDefinition;
  container: Phaser.GameObjects.Container;
  clue: Phaser.GameObjects.Text | null;
  unlocked?: boolean;
}

interface WorldSceneState {
  scene: Phaser.Scene;
  clubhouse: boolean;
  entries: RaceEntryRuntime[];
  feedback: Phaser.GameObjects.Text;
  feedbackTimer: Phaser.Time.TimerEvent | null;
}

interface RaceLaunchContext {
  mode: RaceLaunchMode;
  originSceneKey: WorldSceneKey;
  cup?: RaceHubCup;
}

const WORLD_SCENE_KEYS: readonly WorldSceneKey[] = [
  'RainbowRunEntryScene',
  'CrystalCupEntryScene',
  'WhisperingWoodsScene',
  'StarlightBeachScene',
];

const ENTRIES: readonly RaceEntryDefinition[] = [
  {
    id: 'petal-parade',
    sceneKey: 'RainbowRunEntryScene',
    label: 'Petal Parade',
    actionLabel: 'Race',
    icon: '🌸',
    position: RAINBOW_RUN_HUB_LAYOUT.expandedRaceEntries.petalParade,
    radius: 165,
    courseId: PETAL_PARADE_RACE_ID,
    gateAccent: 0xf59fc9,
  },
  {
    id: 'meadow-cup',
    sceneKey: 'RainbowRunEntryScene',
    label: 'Rainbow Meadow Cup',
    actionLabel: 'View Cup',
    icon: '🏅',
    position: RAINBOW_RUN_CLUBHOUSE.records,
    radius: 126,
    clubhouse: true,
    cup: 'meadow',
  },
  {
    id: 'crystal-cup',
    sceneKey: 'CrystalCupEntryScene',
    label: 'Crystal Cup',
    actionLabel: 'View Cup',
    icon: '🏆',
    position: { x: 900, y: 555 },
    radius: 140,
    cup: 'crystal',
  },
  {
    id: 'meadow-rider-trial',
    sceneKey: 'RainbowRunEntryScene',
    label: RIDER_TRAILS.meadow.title,
    actionLabel: 'Ride trail',
    icon: '✦',
    position: RAINBOW_RUN_HUB_LAYOUT.expandedRaceEntries.meadowTrial,
    radius: 145,
    riderTrail: 'meadow',
    gateAccent: 0x9bd6c1,
  },
  {
    id: 'crystal-rider-trial',
    sceneKey: 'CrystalCupEntryScene',
    label: RIDER_TRAILS.crystal.title,
    actionLabel: 'Ride trail',
    icon: '✦',
    position: { x: 1300, y: 755 },
    radius: 145,
    riderTrail: 'crystal',
    gateAccent: 0xbde7fa,
  },
  {
    id: 'crystal-mooncap',
    sceneKey: 'CrystalCupEntryScene',
    label: 'Mooncap Trail',
    actionLabel: 'Race',
    icon: '🍄',
    position: CRYSTAL_CUP_HUB_LAYOUT.regionalRaceGates.mooncap,
    radius: 145,
    courseId: MOONCAP_TRAIL_RACE_ID,
    gateAccent: 0x83c8ad,
  },
  {
    id: 'crystal-shoreline',
    sceneKey: 'CrystalCupEntryScene',
    label: 'Shoreline Surge',
    actionLabel: 'Race',
    icon: '🐚',
    position: CRYSTAL_CUP_HUB_LAYOUT.regionalRaceGates.shoreline,
    radius: 145,
    courseId: SHORELINE_SURGE_RACE_ID,
    gateAccent: 0x8edcde,
  },
  {
    id: 'mooncap-trail',
    sceneKey: 'WhisperingWoodsScene',
    label: 'Mooncap Trail',
    actionLabel: 'Race',
    icon: '🍄',
    position: { x: 1500, y: 560 },
    radius: 165,
    courseId: MOONCAP_TRAIL_RACE_ID,
  },
  {
    id: 'shoreline-surge',
    sceneKey: 'StarlightBeachScene',
    label: 'Shoreline Surge',
    actionLabel: 'Race',
    icon: '🐚',
    position: { x: 2850, y: 720 },
    radius: 165,
    courseId: SHORELINE_SURGE_RACE_ID,
  },
];

function findPlayer(scene: Phaser.Scene): Phaser.GameObjects.Sprite | null {
  const named = scene.children.getByName(WORLD_PLAYER_NAME);
  if (named instanceof Phaser.GameObjects.Sprite) {
    return named;
  }
  return (
    (scene.children.list.find(
      (object) =>
        object instanceof Phaser.GameObjects.Sprite &&
        object.texture.key.startsWith('player-unicorn-'),
    ) as Phaser.GameObjects.Sprite | undefined) ?? null
  );
}

function distance(left: Point, right: Point): number {
  return Phaser.Math.Distance.Between(left.x, left.y, right.x, right.y);
}

function courseUnlock(save: SaveGame, courseId: string): { unlocked: boolean; clue: string } {
  if (courseId === PETAL_PARADE_RACE_ID) {
    return getPetalParadeUnlockState(save);
  }
  if (courseId === SHORELINE_SURGE_RACE_ID) {
    const unlocked = save.world.flags[BEACH_RACE_ROUTE_READY_FLAG] === true;
    return unlocked
      ? { unlocked: true, clue: 'Skipper’s route is ready.' }
      : { unlocked: false, clue: 'Help Skipper finish Follow the Wind first.' };
  }
  if (courseId === MOONCAP_TRAIL_RACE_ID) {
    const unlocked = save.collections.discoveryIds.includes(WHISPERING_WOODS_REGION_DISCOVERY_ID);
    return unlocked
      ? { unlocked: true, clue: 'Mooncap Trail is ready.' }
      : { unlocked: false, clue: 'Explore Whispering Woods first.' };
  }
  return { unlocked: true, clue: 'Ready to race.' };
}

function entryUnlock(
  save: SaveGame,
  definition: RaceEntryDefinition,
): { unlocked: boolean; clue: string } {
  if (definition.riderTrail === 'meadow' && !isSunriseSprintUnlocked(save)) {
    return { unlocked: false, clue: getNovaRaceClue(save) };
  }
  return definition.courseId
    ? courseUnlock(save, definition.courseId)
    : { unlocked: true, clue: '' };
}

export class R65RaceExpansionWorldManager {
  private readonly saveService = getBrowserSaveService();
  private readonly worldStates = new Map<string, WorldSceneState>();
  private launchContext: RaceLaunchContext | null = null;
  private raceWasActive = false;
  private raceTheme: Phaser.GameObjects.Container | null = null;
  private cupOverlay: Phaser.GameObjects.Container | null = null;
  private cupOverlayScene: Phaser.Scene | null = null;
  private reopenCup: { sceneKey: WorldSceneKey; cup: RaceHubCup } | null = null;

  public constructor(private readonly game: Phaser.Game) {
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
    this.game.events.once(Phaser.Core.Events.DESTROY, () => {
      this.game.events.off(Phaser.Core.Events.POST_STEP, this.update, this);
      this.destroyAll();
    });
  }

  private update(): void {
    this.updateRacePresentationAndReturn();

    for (const sceneKey of WORLD_SCENE_KEYS) {
      const scene = this.game.scene.getScene(sceneKey);
      if (!scene?.scene.isActive()) {
        this.destroyWorldState(sceneKey);
        continue;
      }
      this.updateWorldState(this.ensureWorldState(scene, sceneKey), sceneKey);
    }

    if (!this.reopenCup) {
      return;
    }
    const { sceneKey: returnSceneKey, cup } = this.reopenCup;
    const returnScene = this.game.scene.getScene(returnSceneKey);
    if (returnScene?.scene.isActive()) {
      this.reopenCup = null;
      this.openCupOverlay(returnScene, returnSceneKey, cup);
    }
  }

  private ensureWorldState(scene: Phaser.Scene, sceneKey: WorldSceneKey): WorldSceneState {
    const clubhouse =
      sceneKey === 'RainbowRunEntryScene' && scene.data.get(RAINBOW_RUN_CLUBHOUSE_DATA) === true;
    const existing = this.worldStates.get(sceneKey);
    if (existing?.scene === scene && existing.clubhouse === clubhouse && existing.feedback.active) {
      return existing;
    }
    this.destroyWorldState(sceneKey);

    const state: WorldSceneState = {
      scene,
      clubhouse,
      entries: [],
      feedback: scene.add
        .text(GAME_WIDTH / 2, 128, '', {
          color: '#514b65',
          fontFamily: 'system-ui, sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
          align: 'center',
          backgroundColor: '#fff8eaf2',
          padding: { x: 16, y: 9 },
          wordWrap: { width: 720 },
        })
        .setName('r6.5-wp12-race-feedback')
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(20_200)
        .setVisible(false),
      feedbackTimer: null,
    };

    const preview = new URLSearchParams(globalThis.location.search).get('racingPreview') === '1';
    for (const definition of ENTRIES.filter(
      (entry) =>
        entry.sceneKey === sceneKey &&
        Boolean(entry.clubhouse) === clubhouse &&
        (!entry.riderTrail || preview),
    )) {
      state.entries.push(this.createEntry(state, definition));
    }
    this.worldStates.set(sceneKey, state);
    return state;
  }

  private createEntry(state: WorldSceneState, definition: RaceEntryDefinition): RaceEntryRuntime {
    const { x, y } = definition.position;
    if (definition.cup && definition.clubhouse) {
      const container = createRacePlate(state.scene, x, y - 40, 222, 80, 'plum')
        .setName(`r6.5-wp12-race-entry:${definition.id}`)
        .setDepth(WORLD_SORTABLE_DEPTH_FLOOR - 1);
      container.add([
        state.scene.add
          .text(0, -14, definition.label, {
            fontFamily: 'system-ui, sans-serif',
            color: '#fff7e8',
            fontSize: '19px',
            fontStyle: 'bold',
          })
          .setOrigin(0.5),
        state.scene.add
          .text(0, 15, 'Race records and points', {
            fontFamily: 'system-ui, sans-serif',
            color: '#f9d899',
            fontSize: '15px',
          })
          .setOrigin(0.5),
      ]);
      return { definition, container, clue: null };
    }
    const plate = state.scene.add
      .circle(0, 0, definition.cup ? 46 : 38, definition.cup ? 0xffd76e : 0xffefb6, 0.88)
      .setStrokeStyle(5, definition.cup ? 0xb57cb4 : 0xffffff, 0.95);
    const icon = state.scene.add
      .text(0, -2, definition.icon, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: definition.cup ? '38px' : '32px',
      })
      .setOrigin(0.5);
    const name = state.scene.add
      .text(0, -62, definition.label, {
        color: '#594c67',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
        backgroundColor: '#fff9e8ee',
        padding: { x: 9, y: 5 },
      })
      .setOrigin(0.5);
    const clue =
      definition.courseId || definition.riderTrail === 'meadow'
        ? state.scene.add
            .text(0, 61, '', {
              color: '#594c67',
              fontFamily: 'system-ui, sans-serif',
              fontSize: '15px',
              fontStyle: 'bold',
              align: 'center',
              backgroundColor: '#fff9e8f0',
              padding: { x: 9, y: 5 },
              wordWrap: { width: 310 },
            })
            .setOrigin(0.5)
            .setVisible(false)
        : null;
    const isGate = definition.gateAccent !== undefined;
    const container = isGate
      ? createRaceCourseGate(state.scene, x, y, definition.label, definition.gateAccent ?? 0xffe6a6)
      : state.scene.add.container(x, y, [plate, icon, name]);
    if (isGate) {
      plate.destroy();
      icon.destroy();
      name.destroy();
    }
    if (clue) container.add(clue);
    container
      .setName(`r6.5-wp12-race-entry:${definition.id}`)
      .setDepth(definition.sceneKey === 'RainbowRunEntryScene' ? worldDepthForY(y) : 16);

    if (!isGate) {
      state.scene.tweens.add({
        targets: plate,
        alpha: { from: 0.56, to: 1 },
        scale: { from: 0.94, to: 1.08 },
        duration: 980,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.InOut',
      });
    }
    return { definition, container, clue };
  }

  private publishTargets(state: WorldSceneState, sceneKey: WorldSceneKey): void {
    const targets: InteractionTarget[] = state.entries.map(
      ({ definition, container, unlocked }) => ({
        id: `interaction:race-entry:${definition.id}`,
        label: definition.label,
        actionLabel: unlocked ? definition.actionLabel : 'Check unlock',
        actionKind: unlocked ? 'start' : 'inspect',
        position: definition.position,
        interactionRadius: definition.radius,
        priority: 25,
        visible: () => container.active,
        enabled: unlocked || sceneKey === 'RainbowRunEntryScene',
        result: { type: 'callback', activate: () => this.tryActivateEntry(state, definition) },
      }),
    );
    getSceneInteractionRegistry(state.scene).replaceOwnerTargets(`r65-races:${sceneKey}`, targets);
  }

  private updateWorldState(state: WorldSceneState, sceneKey: WorldSceneKey): void {
    const player = findPlayer(state.scene);
    if (!player) {
      return;
    }
    const save = this.saveService.load() ?? this.saveService.createNewGame();

    let changed = false;
    for (const runtime of state.entries) {
      const { definition, clue } = runtime;
      const unlock = entryUnlock(save, definition);
      if (runtime.unlocked !== unlock.unlocked) {
        runtime.unlocked = unlock.unlocked;
        changed = true;
      }
      if (clue) {
        clue.setText(`🔒 ${unlock.clue}`);
        const inRange = distance(player, definition.position) <= definition.radius + 105;
        clue.setVisible(!unlock.unlocked && inRange);
      }
    }
    if (changed) this.publishTargets(state, sceneKey);
  }

  private tryActivateEntry(state: WorldSceneState, definition: RaceEntryDefinition): void {
    const save = this.saveService.load() ?? this.saveService.createNewGame();
    const unlock = entryUnlock(save, definition);
    if (!unlock.unlocked) {
      this.showFeedback(state, `🔒 ${unlock.clue}`);
      return;
    }
    if (definition.riderTrail) {
      this.startRiderTrail(
        state.scene,
        definition.sceneKey,
        definition.riderTrail,
        definition.position,
      );
      return;
    }
    if (definition.cup) {
      if (definition.cup === 'crystal' && !isMeadowCupQualified(save)) {
        this.showFeedback(
          state,
          'Finish Sunrise Sprint and Petal Parade in the Rainbow Meadow Cup first.',
        );
        return;
      }
      this.openCupOverlay(state.scene, definition.sceneKey, definition.cup);
      return;
    }
    if (!definition.courseId) {
      return;
    }
    this.startRace(state.scene, definition.courseId, 'direct', definition.sceneKey);
  }

  private startRiderTrail(
    scene: Phaser.Scene,
    originSceneKey: WorldSceneKey,
    trail: RiderTrailKey,
    returnPoint?: Point,
    cup?: RaceHubCup,
  ): void {
    if (originSceneKey !== 'RainbowRunEntryScene' && originSceneKey !== 'CrystalCupEntryScene')
      return;
    void ensureSceneRegistered(this.game, 'RiderTrialPreviewScene')
      .then(() => {
        if (!scene.scene.isActive()) return;
        this.closeCupOverlay();
        scene.scene.start('RiderTrialPreviewScene', {
          trail,
          returnScene: originSceneKey,
          returnPoint,
          returnToCup: cup
            ? () => {
                this.reopenCup = { sceneKey: originSceneKey, cup };
              }
            : undefined,
        });
      })
      .catch(() => {
        const state = this.worldStates.get(originSceneKey);
        if (state && scene.scene.isActive())
          this.showFeedback(state, 'This trail could not open. Try again.');
      });
  }

  private startCupEvent(
    scene: Phaser.Scene,
    originSceneKey: WorldSceneKey,
    cup: RaceHubCup,
    courseId: string,
  ): void {
    if (courseId === NOVA_TUTORIAL_RACE_ID) {
      this.closeCupOverlay();
      scene.scene.start('NovaTutorialRaceScene');
      return;
    }
    if (courseId === RIDER_CUP_EVENT_IDS.meadow || courseId === RIDER_CUP_EVENT_IDS.crystal) {
      const trail = courseId === RIDER_CUP_EVENT_IDS.meadow ? 'meadow' : 'crystal';
      this.startRiderTrail(scene, originSceneKey, trail, undefined, cup);
      return;
    }
    this.startRace(scene, courseId, 'cup', originSceneKey, cup);
  }

  private startRace(
    scene: Phaser.Scene,
    courseId: string,
    mode: RaceLaunchMode,
    originSceneKey: WorldSceneKey,
    cup?: RaceHubCup,
  ): void {
    this.closeCupOverlay();
    this.launchContext = { mode, originSceneKey, ...(cup && { cup }) };
    this.reopenCup = null;

    const returnToClubhouse = originSceneKey === 'RainbowRunEntryScene' && mode === 'cup';
    if (originSceneKey === 'RainbowRunEntryScene') {
      if (!returnToClubhouse) {
        const { expandedRaceEntries, raceGate } = RAINBOW_RUN_HUB_LAYOUT;
        const point =
          courseId === PETAL_PARADE_RACE_ID ? expandedRaceEntries.petalParade : raceGate.approach;
        setRainbowRunHubPlayerSpawn({ x: point.x, y: point.y + 70 });
      }
      saveLocationCheckpoint(this.saveService, RAINBOW_RUN_HUB_LOCATION_ID);
    } else if (originSceneKey === 'CrystalCupEntryScene') {
      const { mooncap, shoreline } = CRYSTAL_CUP_HUB_LAYOUT.regionalRaceGates;
      const gate =
        courseId === MOONCAP_TRAIL_RACE_ID
          ? mooncap
          : courseId === SHORELINE_SURGE_RACE_ID
            ? shoreline
            : CRYSTAL_CUP_HUB_LAYOUT.raceGate.approach;
      setCrystalCupHubPlayerSpawn({ x: gate.x, y: gate.y + 95 });
      saveLocationCheckpoint(this.saveService, CRYSTAL_CUP_HUB_LOCATION_ID);
    } else if (originSceneKey === 'WhisperingWoodsScene') {
      setWhisperingWoodsPlayerSpawn({ x: 1500, y: 720 });
      setWorldArrivalFacing('WhisperingWoodsScene', 'left');
      saveLocationCheckpoint(this.saveService, WHISPERING_WOODS_LOCATION_ID);
    } else {
      setStarlightBeachPlayerSpawn({ x: 2740, y: 900 });
      setWorldArrivalFacing('StarlightBeachScene', 'left');
      saveLocationCheckpoint(this.saveService, STARLIGHT_BEACH_LOCATION_ID);
    }
    void launchRainbowRunRace(scene, {
      courseId,
      returnScene: originSceneKey,
      returnPayload: returnToClubhouse ? { clubhouse: true } : undefined,
      worldContext: {
        locationId: originSceneKey,
        interactionId:
          mode === 'cup' ? 'interaction:race-entry:rainbow-cup' : 'interaction:race-entry',
        questContext: cup && cup !== 'league' ? `cup:${cup}` : mode,
      },
    });
  }

  private openCupOverlay(
    scene: Phaser.Scene,
    originSceneKey: WorldSceneKey,
    cup: RaceHubCup,
  ): void {
    if (this.cupOverlay?.active) {
      return;
    }
    this.closeCupOverlay();
    const save = this.saveService.load() ?? this.saveService.createNewGame();
    setInteractionModalActive(scene, true);
    this.cupOverlayScene = scene;
    const otherClubhouseCup = cup === 'meadow' ? 'league' : 'meadow';
    this.cupOverlay = createRainbowCupOverlay(
      scene,
      save,
      (courseId) => this.startCupEvent(scene, originSceneKey, cup, courseId),
      () => {
        this.cupOverlay = null;
        if (this.cupOverlayScene) {
          setInteractionModalActive(this.cupOverlayScene, false);
        }
        this.cupOverlayScene = null;
      },
      cup,
      originSceneKey === 'RainbowRunEntryScene'
        ? {
            label: RACE_HUB_CUPS[otherClubhouseCup].title,
            open: () => {
              this.closeCupOverlay();
              this.openCupOverlay(scene, originSceneKey, otherClubhouseCup);
            },
          }
        : undefined,
    );
  }

  private closeCupOverlay(): void {
    if (this.cupOverlayScene) {
      setInteractionModalActive(this.cupOverlayScene, false);
    }
    this.cupOverlayScene = null;
    this.cupOverlay?.destroy(true);
    this.cupOverlay = null;
  }

  private updateRacePresentationAndReturn(): void {
    const raceScene = this.game.scene.getScene('RaceScene');
    const course = getActiveRaceCourse();
    if (raceScene?.scene.isActive()) {
      this.raceWasActive = this.launchContext !== null;
      if (isR65ExpandedRace(course.id)) {
        this.ensureRacePresentation(raceScene, course.id);
      } else {
        this.clearRacePresentation();
      }
      return;
    }

    this.clearRacePresentation();
    if (!this.raceWasActive) {
      return;
    }

    const context = this.launchContext;
    if (!context) {
      this.raceWasActive = false;
      return;
    }
    const originScene = this.game.scene.getScene(context.originSceneKey);
    if (!originScene?.scene.isActive()) {
      return;
    }

    this.raceWasActive = false;
    this.launchContext = null;
    if (context.cup) {
      this.reopenCup = { sceneKey: context.originSceneKey, cup: context.cup };
    }
  }

  private ensureRacePresentation(scene: Phaser.Scene, courseId: string): void {
    const expectedName = `r6.5-wp12-race-theme:${courseId}`;
    if (this.raceTheme?.active && this.raceTheme.name === expectedName) {
      return;
    }
    this.clearRacePresentation();
    this.raceTheme = createR65RacePresentation(scene, courseId);
  }

  private clearRacePresentation(): void {
    this.raceTheme?.destroy(true);
    this.raceTheme = null;
  }

  private showFeedback(state: WorldSceneState, message: string): void {
    state.feedbackTimer?.destroy();
    state.feedback.setText(message).setVisible(true);
    state.feedbackTimer = state.scene.time.delayedCall(3200, () => {
      if (state.feedback.active) {
        state.feedback.setVisible(false);
      }
      state.feedbackTimer = null;
    });
  }

  private destroyWorldState(sceneKey: string): void {
    const state = this.worldStates.get(sceneKey);
    if (!state) {
      return;
    }
    state.feedbackTimer?.destroy();
    getSceneInteractionRegistry(state.scene).clearOwner(`r65-races:${sceneKey}`);
    for (const entry of state.entries) {
      entry.container.destroy(true);
    }
    state.feedback.destroy();
    this.worldStates.delete(sceneKey);
    if (this.cupOverlayScene === state.scene) {
      this.closeCupOverlay();
    }
  }

  private destroyAll(): void {
    for (const sceneKey of [...this.worldStates.keys()]) {
      this.destroyWorldState(sceneKey);
    }
    this.closeCupOverlay();
    this.clearRacePresentation();
    this.launchContext = null;
    this.reopenCup = null;
  }
}

let manager: R65RaceExpansionWorldManager | null = null;

export function getR65RaceExpansionWorldManager(game: Phaser.Game): R65RaceExpansionWorldManager {
  manager ??= new R65RaceExpansionWorldManager(game);
  return manager;
}
