import Phaser from 'phaser';
import { NOVA_TUTORIAL_RACE_ID } from '../../content/r3RaceIds';
import { WHISPERING_WOODS_REGION_DISCOVERY_ID } from '../../content/r5WhisperingWoods';
import {
  MOONCAP_TRAIL_RACE_ID,
  PETAL_PARADE_RACE_ID,
  SHORELINE_SURGE_RACE_ID,
} from '../../content/r65RaceExpansion';
import { BEACH_RACE_ROUTE_READY_FLAG } from '../../content/r65StarlightBeach';
import { setInteractionModalActive } from '../interaction/InteractionModalState';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { launchMiniGame } from '../minigames/MiniGameLauncher';
import { getBrowserSaveService } from '../save/browserSaveService';
import { saveLocationCheckpoint } from '../save/saveLocationCheckpoint';
import type { SaveGame } from '../save/saveSchema';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import {
  CRYSTAL_CUP_CLUBHOUSE_DATA,
  CRYSTAL_CUP_HUB_LAYOUT,
  CRYSTAL_CUP_RECORDS_POSITION,
} from '../world/CrystalCupHubMap';
import {
  RAINBOW_RUN_CLUBHOUSE,
  RAINBOW_RUN_CLUBHOUSE_DATA,
  RAINBOW_RUN_HUB_LAYOUT,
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
import { crystalRacewayPlaytest, crystalRacewayPlaytestUnlock } from './CrystalRacewayPlaytest';
import { createR65RacePresentation, isR65ExpandedRace } from './R65RacePresentation';
import { createRainbowCupOverlay } from './R65RainbowCupOverlay';
import { getActiveRaceCourse } from './RaceCourse';
import { createRaceCourseGate } from './RaceCourseGateArt';
import {
  getRiderTrailUnlockState,
  isMeadowCupQualified,
  type RaceHubCup,
  RIDER_CUP_EVENT_IDS,
} from './RaceHubCups';
import { createRacePlate } from './RaceInterface';
import { launchRainbowRunRace } from './RaceMiniGameAdapter';
import { getPetalParadeUnlockState } from './RaceProgression';
import { getRaceHubReturnScene, type RaceReturnSceneKey } from './RaceReturnContext';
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
  unlocked?: boolean;
}

interface WorldSceneState {
  scene: Phaser.Scene;
  clubhouse: boolean;
  entries: RaceEntryRuntime[];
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
    position: CRYSTAL_CUP_RECORDS_POSITION,
    radius: 126,
    clubhouse: true,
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
    position: CRYSTAL_CUP_HUB_LAYOUT.regionalRaceGates.lantern,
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
  if (crystalRacewayPlaytest && definition.sceneKey === 'CrystalCupEntryScene') {
    return crystalRacewayPlaytestUnlock;
  }
  if (definition.riderTrail) {
    return getRiderTrailUnlockState(save, definition.riderTrail);
  }
  return definition.courseId
    ? courseUnlock(save, definition.courseId)
    : { unlocked: true, clue: '' };
}

export class R65RaceExpansionWorldManager {
  private readonly saveService = getBrowserSaveService();
  private readonly worldStates = new Map<string, WorldSceneState>();
  private raceTheme: Phaser.GameObjects.Container | null = null;
  private cupOverlay: Phaser.GameObjects.Container | null = null;
  private cupOverlayScene: Phaser.Scene | null = null;

  public constructor(private readonly game: Phaser.Game) {
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
    this.game.events.once(Phaser.Core.Events.DESTROY, () => {
      this.game.events.off(Phaser.Core.Events.POST_STEP, this.update, this);
      this.destroyAll();
    });
  }

  private update(): void {
    this.updateRacePresentation();

    for (const sceneKey of WORLD_SCENE_KEYS) {
      const scene = this.game.scene.getScene(sceneKey);
      if (!scene?.scene.isActive()) {
        this.destroyWorldState(sceneKey);
        continue;
      }
      this.updateWorldState(this.ensureWorldState(scene, sceneKey), sceneKey);
    }
  }

  private ensureWorldState(scene: Phaser.Scene, sceneKey: WorldSceneKey): WorldSceneState {
    const clubhouse =
      (sceneKey === 'RainbowRunEntryScene' &&
        scene.data.get(RAINBOW_RUN_CLUBHOUSE_DATA) === true) ||
      (sceneKey === 'CrystalCupEntryScene' && scene.data.get(CRYSTAL_CUP_CLUBHOUSE_DATA) === true);
    const existing = this.worldStates.get(sceneKey);
    if (
      existing?.scene === scene &&
      existing.clubhouse === clubhouse &&
      existing.entries.every(({ container }) => container.active)
    ) {
      return existing;
    }
    this.destroyWorldState(sceneKey);

    const state: WorldSceneState = {
      scene,
      clubhouse,
      entries: [],
    };

    for (const definition of ENTRIES.filter(
      (entry) => entry.sceneKey === sceneKey && Boolean(entry.clubhouse) === clubhouse,
    )) {
      state.entries.push(this.createEntry(state, definition));
    }
    this.worldStates.set(sceneKey, state);
    return state;
  }

  private createEntry(state: WorldSceneState, definition: RaceEntryDefinition): RaceEntryRuntime {
    const { x, y } = definition.position;
    if (definition.cup && definition.clubhouse) {
      const container = createRacePlate(state.scene, x, y - 32, 222, 80, 'plum')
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
      return { definition, container };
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
    const isGate = definition.gateAccent !== undefined;
    const container = isGate
      ? createRaceCourseGate(state.scene, x, y, definition.label, definition.gateAccent ?? 0xffe6a6)
      : state.scene.add.container(x, y, [plate, icon, name]);
    if (isGate) {
      plate.destroy();
      icon.destroy();
      name.destroy();
    }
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
    return { definition, container };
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
        enabled:
          unlocked || definition.riderTrail !== undefined || sceneKey === 'RainbowRunEntryScene',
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
      const { definition } = runtime;
      const unlock = entryUnlock(save, definition);
      if (runtime.unlocked !== unlock.unlocked) {
        runtime.unlocked = unlock.unlocked;
        changed = true;
      }
    }
    if (changed) this.publishTargets(state, sceneKey);
  }

  private tryActivateEntry(state: WorldSceneState, definition: RaceEntryDefinition): void {
    if (definition.riderTrail) {
      this.startRiderTrail(state.scene, definition.sceneKey, definition.riderTrail);
      return;
    }
    const save = this.saveService.load() ?? this.saveService.createNewGame();
    const unlock = entryUnlock(save, definition);
    if (!unlock.unlocked) {
      getWorldFeedbackPresenter(state.scene).showGuidance(unlock.clue);
      return;
    }
    if (definition.cup) {
      if (definition.cup === 'crystal' && !crystalRacewayPlaytest && !isMeadowCupQualified(save)) {
        getWorldFeedbackPresenter(state.scene).showGuidance(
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
  ): void {
    if (originSceneKey !== 'RainbowRunEntryScene' && originSceneKey !== 'CrystalCupEntryScene')
      return;
    const save = this.saveService.load() ?? this.saveService.createNewGame();
    const unlock =
      crystalRacewayPlaytest && trail === 'crystal' && originSceneKey === 'CrystalCupEntryScene'
        ? crystalRacewayPlaytestUnlock
        : getRiderTrailUnlockState(save, trail);
    if (!unlock.unlocked) {
      getWorldFeedbackPresenter(scene).showGuidance(unlock.clue);
      return;
    }
    this.closeCupOverlay();
    void launchMiniGame(scene, {
      gameId: MINI_GAME_IDS.rainbowRunRacing,
      source: 'world',
      variantId: RIDER_CUP_EVENT_IDS[trail],
      returnTarget: { sceneKey: originSceneKey, mode: 'start', payload: {} },
      worldContext: { locationId: originSceneKey, interactionId: 'interaction:race-entry:trail' },
    }).catch(() => {
      if (scene.scene.isActive())
        getWorldFeedbackPresenter(scene).showGuidance('This trail could not open. Try again.');
    });
  }

  private startCupEvent(
    scene: Phaser.Scene,
    originSceneKey: WorldSceneKey,
    courseId: string,
  ): void {
    if (courseId === NOVA_TUTORIAL_RACE_ID) {
      this.closeCupOverlay();
      scene.scene.start('NovaTutorialRaceScene');
      return;
    }
    if (courseId === RIDER_CUP_EVENT_IDS.meadow || courseId === RIDER_CUP_EVENT_IDS.crystal) {
      const trail = courseId === RIDER_CUP_EVENT_IDS.meadow ? 'meadow' : 'crystal';
      this.startRiderTrail(scene, originSceneKey, trail);
      return;
    }
    this.startRace(scene, courseId, 'cup', originSceneKey);
  }

  private startRace(
    scene: Phaser.Scene,
    courseId: string,
    mode: RaceLaunchMode,
    originSceneKey: WorldSceneKey,
  ): void {
    this.closeCupOverlay();
    const returnScene =
      mode === 'cup' ? getRaceHubReturnScene(courseId, originSceneKey) : originSceneKey;
    if (originSceneKey === 'WhisperingWoodsScene') {
      setWhisperingWoodsPlayerSpawn({ x: 1500, y: 720 });
      setWorldArrivalFacing('WhisperingWoodsScene', 'left');
      saveLocationCheckpoint(this.saveService, WHISPERING_WOODS_LOCATION_ID);
    } else if (originSceneKey === 'StarlightBeachScene') {
      setStarlightBeachPlayerSpawn({ x: 2740, y: 900 });
      setWorldArrivalFacing('StarlightBeachScene', 'left');
      saveLocationCheckpoint(this.saveService, STARLIGHT_BEACH_LOCATION_ID);
    }
    void launchRainbowRunRace(scene, {
      courseId,
      returnScene,
      worldContext: {
        locationId: originSceneKey,
        interactionId:
          mode === 'cup' ? 'interaction:race-entry:rainbow-cup' : 'interaction:race-entry',
        questContext: mode,
      },
    }).catch(() => {
      if (scene.scene.isActive())
        getWorldFeedbackPresenter(scene).showGuidance('This race could not open. Try again.');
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
    this.cupOverlay = createRainbowCupOverlay(
      scene,
      save,
      (courseId) => this.startCupEvent(scene, originSceneKey, courseId),
      () => {
        this.cupOverlay = null;
        if (this.cupOverlayScene) {
          setInteractionModalActive(this.cupOverlayScene, false);
        }
        this.cupOverlayScene = null;
      },
      cup,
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

  private updateRacePresentation(): void {
    const raceScene = this.game.scene.getScene('RaceScene');
    const course = getActiveRaceCourse();
    if (raceScene?.scene.isActive()) {
      if (isR65ExpandedRace(course.id)) {
        this.ensureRacePresentation(raceScene, course.id);
      } else {
        this.clearRacePresentation();
      }
      return;
    }

    this.clearRacePresentation();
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

  private destroyWorldState(sceneKey: string): void {
    const state = this.worldStates.get(sceneKey);
    if (!state) {
      return;
    }
    getSceneInteractionRegistry(state.scene).clearOwner(`r65-races:${sceneKey}`);
    for (const entry of state.entries) {
      entry.container.destroy(true);
    }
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
  }
}

let manager: R65RaceExpansionWorldManager | null = null;

export function getR65RaceExpansionWorldManager(game: Phaser.Game): R65RaceExpansionWorldManager {
  manager ??= new R65RaceExpansionWorldManager(game);
  return manager;
}
