import Phaser from 'phaser';
import { NOVA_TUTORIAL_RACE_ID } from '../../content/r3RaceIds';
import { BROOK_BRIDGE_RUN_RACE_ID, GROTTO_GLOW_SPRINT_RACE_ID } from '../../content/r5RaceIds';
import {
  GLOWFERN_SPRINT_RACE_ID,
  MOONCAP_TRAIL_RACE_ID,
  MOSSY_HOLLOW_DASH_RACE_ID,
  PETAL_PARADE_RACE_ID,
  SHORELINE_SURGE_RACE_ID,
  STAR_DUNES_DASH_RACE_ID,
  TIDE_POOL_SURF_RACE_ID,
  MOONLIT_POINT_SURF_RACE_ID,
} from '../../content/r65RaceExpansion';
import { setInteractionModalActive } from '../interaction/InteractionModalState';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { launchMiniGame } from '../minigames/MiniGameLauncher';
import { getBrowserSaveService } from '../save/browserSaveService';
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
import { BEACH_CUP_LAYOUT } from '../world/StarlightBeachLocation';
import { WOODS_CUP_LAYOUT } from '../world/WhisperingWoodsMap';
import { WORLD_SORTABLE_DEPTH_FLOOR, worldDepthForY } from '../world/WorldDepth';
import { WORLD_PLAYER_NAME } from '../world/WorldTraversalPolishManager';
import { createRainbowCupOverlay } from './R65RainbowCupOverlay';
import { createRaceCourseGate } from './RaceCourseGateArt';
import {
  getBeachCupUnlockState,
  getCrystalCupUnlockState,
  getRaceCupForCourse,
  getRiderTrailKey,
  getRiderTrailUnlockState,
  getWoodsCupUnlockState,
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
  approachPosition?: Point;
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
  'WoodsCupEntryScene',
  'BeachCupEntryScene',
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
    id: 'brook-bridge-run',
    sceneKey: 'CrystalCupEntryScene',
    label: 'Brook Bridge Run',
    actionLabel: 'Race',
    icon: '🌉',
    position: CRYSTAL_CUP_HUB_LAYOUT.regionalRaceGates.bridge,
    radius: 145,
    courseId: BROOK_BRIDGE_RUN_RACE_ID,
    gateAccent: 0x8dcade,
  },
  {
    id: 'crystal-grotto-glow',
    sceneKey: 'CrystalCupEntryScene',
    label: 'Grotto Glow Sprint',
    actionLabel: 'Race',
    icon: '✦',
    position: CRYSTAL_CUP_HUB_LAYOUT.regionalRaceGates.grotto,
    radius: 145,
    courseId: GROTTO_GLOW_SPRINT_RACE_ID,
    gateAccent: 0xb9a9f0,
  },
  {
    id: 'woods-cup',
    sceneKey: 'WoodsCupEntryScene',
    label: 'Whispering Woods Cup',
    actionLabel: 'View Cup',
    icon: '🏆',
    position: WOODS_CUP_LAYOUT.board,
    approachPosition: WOODS_CUP_LAYOUT.boardApproach,
    radius: 84,
    cup: 'woods',
  },
  {
    id: 'mooncap-trail',
    sceneKey: 'WoodsCupEntryScene',
    label: 'Mooncap Trail',
    actionLabel: 'Race',
    icon: '🍄',
    position: WOODS_CUP_LAYOUT.mooncap,
    radius: 165,
    courseId: MOONCAP_TRAIL_RACE_ID,
    gateAccent: 0x83c8ad,
  },
  {
    id: 'mossy-hollow-dash',
    sceneKey: 'WoodsCupEntryScene',
    label: 'Mossy Hollow Dash',
    actionLabel: 'Race',
    icon: '🍂',
    position: WOODS_CUP_LAYOUT.hollow,
    radius: 145,
    courseId: MOSSY_HOLLOW_DASH_RACE_ID,
    gateAccent: 0xe6bc77,
  },
  {
    id: 'glowfern-sprint',
    sceneKey: 'WoodsCupEntryScene',
    label: 'Glowfern Sprint',
    actionLabel: 'Race',
    icon: '🌿',
    position: WOODS_CUP_LAYOUT.glowfern,
    radius: 145,
    courseId: GLOWFERN_SPRINT_RACE_ID,
    gateAccent: 0x8de4da,
  },
  {
    id: 'woods-rider-trial',
    sceneKey: 'WoodsCupEntryScene',
    label: RIDER_TRAILS.woods.title,
    actionLabel: 'Ride trail',
    icon: '✦',
    position: WOODS_CUP_LAYOUT.lantern,
    radius: 145,
    riderTrail: 'woods',
    gateAccent: 0xb3adf2,
  },
  {
    id: 'shoreline-surge',
    sceneKey: 'BeachCupEntryScene',
    label: 'Shoreline Surge',
    actionLabel: 'Race',
    icon: '🐚',
    position: BEACH_CUP_LAYOUT.shoreline,
    radius: 145,
    courseId: SHORELINE_SURGE_RACE_ID,
    gateAccent: 0xe2c58a,
  },
  {
    id: 'star-dunes-dash',
    sceneKey: 'BeachCupEntryScene',
    label: 'Star Dunes Dash',
    actionLabel: 'Race',
    icon: '🐚',
    position: BEACH_CUP_LAYOUT.dunes,
    radius: 145,
    courseId: STAR_DUNES_DASH_RACE_ID,
    gateAccent: 0xe9b76b,
  },
  {
    id: 'tide-pool-surf',
    sceneKey: 'BeachCupEntryScene',
    label: 'Tide Pool Surf',
    actionLabel: 'Surf race',
    icon: '🌊',
    position: BEACH_CUP_LAYOUT.tidePool,
    radius: 145,
    courseId: TIDE_POOL_SURF_RACE_ID,
    gateAccent: 0x54c7d5,
  },
  {
    id: 'moonlit-point-surf',
    sceneKey: 'BeachCupEntryScene',
    label: 'Moonlit Point Surf',
    actionLabel: 'Surf race',
    icon: '🌙',
    position: BEACH_CUP_LAYOUT.moonlit,
    radius: 145,
    courseId: MOONLIT_POINT_SURF_RACE_ID,
    gateAccent: 0x9eb5ec,
  },
  {
    id: 'beach-cup',
    sceneKey: 'BeachCupEntryScene',
    label: 'Race Records',
    actionLabel: 'View Cup',
    icon: '🏰',
    position: BEACH_CUP_LAYOUT.board,
    approachPosition: BEACH_CUP_LAYOUT.boardApproach,
    radius: 126,
    cup: 'beach',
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
  if (courseId === GROTTO_GLOW_SPRINT_RACE_ID || courseId === BROOK_BRIDGE_RUN_RACE_ID) {
    return getCrystalCupUnlockState(save);
  }
  if (courseId === PETAL_PARADE_RACE_ID) {
    return getPetalParadeUnlockState(save);
  }
  if (getRaceCupForCourse(courseId) === 'beach') {
    return getBeachCupUnlockState(save);
  }
  if (getRaceCupForCourse(courseId) === 'woods') {
    return getWoodsCupUnlockState(save);
  }
  return { unlocked: true, clue: 'Ready to race.' };
}

function entryUnlock(
  save: SaveGame,
  definition: RaceEntryDefinition,
): { unlocked: boolean; clue: string } {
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
    if (definition.cup === 'beach') {
      const container = this.createBeachRecordsBoard(state.scene, x, y);
      return { definition, container };
    }
    if (definition.cup) {
      const container = createRacePlate(
        state.scene,
        x,
        y - 32,
        definition.cup === 'woods' ? 266 : 222,
        80,
        'plum',
      )
        .setName(`r6.5-wp12-race-entry:${definition.id}`)
        .setDepth(
          definition.cup === 'woods' ? worldDepthForY(y, 0.4) : WORLD_SORTABLE_DEPTH_FLOOR - 1,
        );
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
      .setDepth(
        definition.sceneKey === 'RainbowRunEntryScene' ||
          definition.sceneKey === 'WoodsCupEntryScene' ||
          definition.sceneKey === 'BeachCupEntryScene'
          ? worldDepthForY(y)
          : 16,
      );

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

  private createBeachRecordsBoard(
    scene: Phaser.Scene,
    x: number,
    y: number,
  ): Phaser.GameObjects.Container {
    const art = scene.add.graphics();
    art.fillStyle(0xb49369, 0.42).fillEllipse(0, 4, 230, 27);
    for (const postX of [-95, 95]) {
      art.fillStyle(0x805c3b).fillRoundedRect(postX - 10, -135, 20, 143, 5);
      art.fillStyle(0xc79e6c).fillRoundedRect(postX - 7, -134, 14, 137, 4);
      art.fillStyle(0xe9c592).fillEllipse(postX, -135, 23, 10);
    }
    art.fillStyle(0x805c3b).fillRoundedRect(-116, -140, 232, 122, 10);
    art.fillStyle(0xe4ba80).fillRoundedRect(-111, -135, 222, 112, 8);
    art.fillStyle(0x326b78).fillRoundedRect(-103, -128, 206, 98, 5);
    art.fillStyle(0xfff0cb).fillRoundedRect(-94, -96, 188, 58, 4);
    for (const pinX of [-85, 85]) {
      art.fillStyle(0xd9a65b).fillCircle(pinX, -90, 3);
    }
    art.lineStyle(2, 0xd5bc91, 0.85).lineBetween(-84, -68, 84, -68);
    const title = scene.add
      .text(0, -112, 'RACE RECORDS', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#fff4d6',
      })
      .setName('beach-cup-hub:records-board-title')
      .setOrigin(0.5);
    const races = scene.add
      .text(0, -81, 'LAND  •  SURF', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#805a40',
      })
      .setOrigin(0.5);
    const hint = scene.add
      .text(0, -53, 'Cup standings & best times', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '12px',
        color: '#326b78',
      })
      .setOrigin(0.5);
    return scene.add
      .container(x, y, [art, title, races, hint])
      .setName('r6.5-wp12-race-entry:beach-cup')
      .setDepth(worldDepthForY(y, 0.4));
  }

  private publishTargets(state: WorldSceneState, sceneKey: WorldSceneKey): void {
    const targets: InteractionTarget[] = state.entries.map(
      ({ definition, container, unlocked }) => ({
        id: `interaction:race-entry:${definition.id}`,
        label: definition.label,
        actionLabel: unlocked ? definition.actionLabel : 'Check unlock',
        actionKind: unlocked ? 'start' : 'inspect',
        position: definition.position,
        approachPosition: definition.approachPosition,
        directArea:
          definition.cup === 'beach'
            ? { width: 232, height: 150, offsetY: -66 }
            : definition.cup === 'woods'
              ? { width: 266, height: 80, offsetY: -32 }
              : sceneKey === 'WoodsCupEntryScene' && definition.gateAccent !== undefined
                ? { width: 212, height: 232, offsetY: -79 }
                : undefined,
        interactionRadius: definition.radius,
        priority: 25,
        visible: () => container.active,
        enabled:
          unlocked ||
          (definition.courseId !== undefined &&
            getRaceCupForCourse(definition.courseId) === 'beach') ||
          definition.riderTrail !== undefined ||
          definition.courseId === GROTTO_GLOW_SPRINT_RACE_ID ||
          definition.courseId === BROOK_BRIDGE_RUN_RACE_ID ||
          sceneKey === 'RainbowRunEntryScene',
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
      if (definition.cup === 'crystal' && !isMeadowCupQualified(save)) {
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
    if (
      originSceneKey !== 'RainbowRunEntryScene' &&
      originSceneKey !== 'CrystalCupEntryScene' &&
      originSceneKey !== 'WoodsCupEntryScene'
    )
      return;
    const save = this.saveService.load() ?? this.saveService.createNewGame();
    const unlock = getRiderTrailUnlockState(save, trail);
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
    const save = this.saveService.load() ?? this.saveService.createNewGame();
    if (getRaceCupForCourse(courseId) === 'beach' && !getBeachCupUnlockState(save).unlocked) {
      getWorldFeedbackPresenter(scene).showGuidance(getBeachCupUnlockState(save).clue);
      return;
    }
    const trail = getRiderTrailKey(courseId);
    if (trail) {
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
  }
}

let manager: R65RaceExpansionWorldManager | null = null;

export function getR65RaceExpansionWorldManager(game: Phaser.Game): R65RaceExpansionWorldManager {
  manager ??= new R65RaceExpansionWorldManager(game);
  return manager;
}
