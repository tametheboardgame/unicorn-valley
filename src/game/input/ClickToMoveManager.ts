import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { bindPlayerEntityNavigation } from '../player/PlayerEntity';
import { DEFAULT_PLAYER_SPEED, type PlayerMovementCommand } from '../player/PlayerMovement';
import { COTTAGE_INTERIOR_MAP } from '../world/CottageInteriorMap';
import { CRYSTAL_BROOK_MAP } from '../world/CrystalBrookMap';
import type { MapPoint, TraversalMapDefinition } from '../world/MapTraversal';
import { CRYSTAL_GROTTO_MAP, FIREFLY_GROVE_MAP } from '../world/MicroLocationTraversalMaps';
import { MOONFLOWER_GLADE_MAP } from '../world/MoonflowerGladeMap';
import { RAINBOW_MEADOW_MAP } from '../world/RainbowMeadowMap';
import {
  RAINBOW_RUN_CLUBHOUSE_DATA,
  RAINBOW_RUN_CLUBHOUSE_MAP,
  RAINBOW_RUN_HUB_MAP,
} from '../world/RainbowRunHubMap';
import { SUNBEAM_VILLAGE_MAP } from '../world/SunbeamVillageMap';
import {
  getVillageInteriorMap,
  isVillageInteriorId,
  VILLAGE_INTERIOR_SCENE_DATA_KEY,
} from '../world/VillageInteriorMap';
import { WHISPERING_WOODS_MAP, WOODS_CUP_HUB_MAP } from '../world/WhisperingWoodsMap';
import { parsePlayerFacing, resolveClickNavigationFacing } from './ClickNavigationFacing';
import { findClickNavigationPath } from './ClickNavigationPath';
import {
  CLICK_NAVIGATION_MAP_DATA_KEY,
  CLICK_NAVIGATION_SUPPORTED_SCENES,
} from './ClickNavigationSceneClassification';
import { clickNavigationStepScale } from './ClickNavigationStep';
import { isExplorationMovementBlocked } from './ExplorationMovementBlocker';
import { hasHeldExplorationMovementInput } from './KeyboardInputAdapter';

type NavigationMode = 'ground' | 'interaction';

interface NavigationState {
  player: Phaser.Physics.Arcade.Sprite | null;
  pendingArrival: (() => void) | null;
  path: MapPoint[];
  mode: NavigationMode;
  arrivalDistance: number;
  onArrive: (() => void) | null;
  interactionTargetId: string | null;
  waypointIndex: number;
  target: MapPoint | null;
  marker: Phaser.GameObjects.Container | null;
  lastDistance: number;
  lastProgressAt: number;
  pointerHandler: (
    pointer: Phaser.Input.Pointer,
    currentlyOver: Phaser.GameObjects.GameObject[],
  ) => void;
}

const SUPPORTED_SCENES = new Set<string>(CLICK_NAVIGATION_SUPPORTED_SCENES);

const PATCH_NAVIGATION_MAP: TraversalMapDefinition = {
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  margin: 80,
  playerSpawn: { x: 250, y: 500 },
  colliders: [],
};

const HOLLOW_TREE_NOOK_NAVIGATION_MAP: TraversalMapDefinition = {
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  margin: 65,
  playerSpawn: { x: GAME_WIDTH / 2, y: GAME_HEIGHT - 150 },
  colliders: [
    {
      id: 'collision:hollow-tree-nook-upper-bound',
      x: GAME_WIDTH / 2,
      y: 90,
      width: GAME_WIDTH,
      height: 50,
    },
  ],
};

const WINDMILL_LOOKOUT_NAVIGATION_MAP: TraversalMapDefinition = {
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  margin: 70,
  playerSpawn: { x: GAME_WIDTH / 2, y: GAME_HEIGHT - 160 },
  colliders: [],
};

const NAVIGATION_MAPS: Readonly<Record<string, TraversalMapDefinition>> = {
  MoonflowerGladeScene: MOONFLOWER_GLADE_MAP,
  SunbeamVillageScene: SUNBEAM_VILLAGE_MAP,
  RainbowMeadowScene: RAINBOW_MEADOW_MAP,
  RainbowRunEntryScene: RAINBOW_RUN_HUB_MAP,
  CrystalBrookScene: CRYSTAL_BROOK_MAP,
  WhisperingWoodsScene: WHISPERING_WOODS_MAP,
  WoodsCupEntryScene: WOODS_CUP_HUB_MAP,
  CottageInteriorScene: COTTAGE_INTERIOR_MAP,
  MoonflowerPatchScene: PATCH_NAVIGATION_MAP,
  HollowTreeNookScene: HOLLOW_TREE_NOOK_NAVIGATION_MAP,
  WindmillLookoutScene: WINDMILL_LOOKOUT_NAVIGATION_MAP,
  CrystalGrottoScene: CRYSTAL_GROTTO_MAP,
  FireflyGroveScene: FIREFLY_GROVE_MAP,
};

function navigationMapForScene(scene: Phaser.Scene): TraversalMapDefinition | undefined {
  if (
    scene.scene.key === 'GrandFinalVenueScene' ||
    scene.scene.key === 'GrandFinalRoomScene' ||
    scene.scene.key === 'CrystalCupEntryScene' ||
    scene.scene.key === 'BeachCupEntryScene' ||
    scene.scene.key === 'StarlightBeachScene'
  ) {
    return scene.data.get(CLICK_NAVIGATION_MAP_DATA_KEY) as TraversalMapDefinition | undefined;
  }
  if (scene.scene.key === 'RainbowRunEntryScene' && scene.data.get(RAINBOW_RUN_CLUBHOUSE_DATA)) {
    return RAINBOW_RUN_CLUBHOUSE_MAP;
  }
  if (scene.scene.key === 'VillageInteriorScene') {
    const interiorId = scene.data.get(VILLAGE_INTERIOR_SCENE_DATA_KEY);
    return isVillageInteriorId(interiorId) ? getVillageInteriorMap(interiorId) : undefined;
  }
  return NAVIGATION_MAPS[scene.scene.key];
}

const WAYPOINT_REACHED_DISTANCE = 22;
const STUCK_TIMEOUT_MS = 950;
const MIN_PROGRESS_DISTANCE = 2;
export const CLICK_TO_MOVE_MANAGER_REGISTRY_KEY = 'click-to-move-manager';

function isPlayerSprite(
  gameObject: Phaser.GameObjects.GameObject,
): gameObject is Phaser.Physics.Arcade.Sprite {
  return (
    gameObject instanceof Phaser.Physics.Arcade.Sprite &&
    gameObject.texture.key.startsWith('player-unicorn-')
  );
}

export class ClickToMoveManager {
  private readonly states = new WeakMap<Phaser.Scene, NavigationState>();

  public constructor(private readonly game: Phaser.Game) {
    this.game.registry.set(CLICK_TO_MOVE_MANAGER_REGISTRY_KEY, this);
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
  }

  private update(): void {
    for (const scene of this.game.scene.getScenes(true)) {
      if (!SUPPORTED_SCENES.has(scene.scene.key)) {
        continue;
      }

      const state = this.ensureScene(scene);
      const player = scene.children.list.find(isPlayerSprite);
      if (!player) {
        this.cancel(state);
        continue;
      }

      if (state.player !== player) {
        state.player = player;
        bindPlayerEntityNavigation(player, (manual) =>
          this.resolveMovement(scene, state, player, manual),
        );
      }

      if (isExplorationMovementBlocked(scene) || hasHeldExplorationMovementInput()) {
        this.cancel(state);
        continue;
      }

      // Arrivals can start conversations or change scenes. Run them after the scene's update,
      // not while PlayerEntity is applying movement and selecting its next animation frame.
      const onArrive = state.pendingArrival;
      state.pendingArrival = null;
      onArrive?.();
    }
  }

  private resolveMovement(
    scene: Phaser.Scene,
    state: NavigationState,
    player: Phaser.Physics.Arcade.Sprite,
    manual: PlayerMovementCommand,
  ): PlayerMovementCommand | null {
    if (state.path.length === 0) {
      return null;
    }
    if (manual.motionState === 'moving' || hasHeldExplorationMovementInput()) {
      this.cancel(state);
      return null;
    }

    let waypoint = state.path[state.waypointIndex];
    while (waypoint) {
      const distance = Phaser.Math.Distance.Between(player.x, player.y, waypoint.x, waypoint.y);
      const isFinalWaypoint = state.waypointIndex === state.path.length - 1;
      const reachedDistance = isFinalWaypoint
        ? Math.max(WAYPOINT_REACHED_DISTANCE, state.arrivalDistance)
        : WAYPOINT_REACHED_DISTANCE;
      if (distance > reachedDistance) {
        break;
      }

      state.waypointIndex += 1;
      state.lastDistance = Number.POSITIVE_INFINITY;
      state.lastProgressAt = scene.time.now;
      waypoint = state.path[state.waypointIndex];
    }

    if (!waypoint) {
      const onArrive = state.onArrive;
      this.cancel(state);
      state.pendingArrival = onArrive;
      return manual;
    }

    const directionX = waypoint.x - player.x;
    const directionY = waypoint.y - player.y;
    const distance = Math.hypot(directionX, directionY);
    if (distance < state.lastDistance - MIN_PROGRESS_DISTANCE) {
      state.lastDistance = distance;
      state.lastProgressAt = scene.time.now;
    } else if (scene.time.now - state.lastProgressAt >= STUCK_TIMEOUT_MS) {
      this.cancel(state);
      return manual;
    }

    // Face the destination rather than oscillating with short intermediate waypoints.
    const target = state.target ?? waypoint;
    const facing = resolveClickNavigationFacing(
      target.x - player.x,
      target.y - player.y,
      parsePlayerFacing(player.getData('player-facing')),
    );
    return {
      velocityX: (directionX / distance) * DEFAULT_PLAYER_SPEED,
      velocityY: (directionY / distance) * DEFAULT_PLAYER_SPEED,
      facing,
      motionState: 'moving',
    };
  }

  private ensureScene(scene: Phaser.Scene): NavigationState {
    const existing = this.states.get(scene);
    if (existing) {
      return existing;
    }

    const state: NavigationState = {
      player: null,
      pendingArrival: null,
      path: [],
      mode: 'ground',
      arrivalDistance: WAYPOINT_REACHED_DISTANCE,
      onArrive: null,
      interactionTargetId: null,
      waypointIndex: 0,
      target: null,
      marker: null,
      lastDistance: Number.POSITIVE_INFINITY,
      lastProgressAt: scene.time.now,
      pointerHandler: () => undefined,
    };

    state.pointerHandler = (
      pointer: Phaser.Input.Pointer,
      currentlyOver: Phaser.GameObjects.GameObject[],
    ) => {
      if (pointer.button !== 0 || isExplorationMovementBlocked(scene)) {
        return;
      }
      if (
        currentlyOver.some(
          (object) =>
            object.getData('interaction-direct-zone') === true ||
            object.name === 'touch-movement-gallop',
        )
      ) {
        return;
      }
      if (currentlyOver.length > 0 || hasHeldExplorationMovementInput()) {
        this.cancel(state);
        return;
      }

      const player = scene.children.list.find(isPlayerSprite);
      const map = navigationMapForScene(scene);
      if (!player || !map) {
        return;
      }

      const worldPoint = scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const path = findClickNavigationPath(
        map,
        { x: player.x, y: player.y },
        { x: worldPoint.x, y: worldPoint.y },
      );
      if (path.length === 0) {
        this.cancel(state);
        return;
      }

      this.startNavigation(scene, state, path, WAYPOINT_REACHED_DISTANCE, null, 'ground', null);
    };

    const physicsWorld = scene.physics.world;
    const boundCatchUpStep = (seconds: number) => {
      const waypoint = state.path[state.waypointIndex];
      const body = state.player?.body;
      if (!waypoint || !(body instanceof Phaser.Physics.Arcade.Body)) return;
      if (isExplorationMovementBlocked(scene) || hasHeldExplorationMovementInput()) return;

      // Body coordinates reflect the physics step just completed; sprite position updates later.
      const { x, y } = body.velocity;
      const scale = clickNavigationStepScale(
        waypoint.x - body.center.x,
        waypoint.y - body.center.y,
        x,
        y,
        seconds,
      );
      if (scale < 1) body.setVelocity(x * scale, y * scale);
    };
    physicsWorld.on(Phaser.Physics.Arcade.Events.WORLD_STEP, boundCatchUpStep);
    scene.input.on('pointerdown', state.pointerHandler);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      physicsWorld.off(Phaser.Physics.Arcade.Events.WORLD_STEP, boundCatchUpStep);
      scene.input.off('pointerdown', state.pointerHandler);
      if (state.player) bindPlayerEntityNavigation(state.player, null);
      this.cancel(state);
      this.states.delete(scene);
    });
    this.states.set(scene, state);
    return state;
  }

  public navigateToInteraction(
    scene: Phaser.Scene,
    interactionTargetId: string,
    target: MapPoint,
    arrivalDistance: number,
    onArrive: () => void,
  ): boolean {
    const state = this.ensureScene(scene);
    const player = scene.children.list.find(isPlayerSprite);
    const map = navigationMapForScene(scene);
    if (!player || !map || isExplorationMovementBlocked(scene)) {
      return false;
    }

    const path = findClickNavigationPath(map, { x: player.x, y: player.y }, target);
    if (path.length === 0) {
      this.cancel(state);
      return false;
    }

    this.startNavigation(
      scene,
      state,
      path,
      arrivalDistance,
      onArrive,
      'interaction',
      interactionTargetId,
    );
    return true;
  }

  private startNavigation(
    scene: Phaser.Scene,
    state: NavigationState,
    path: MapPoint[],
    arrivalDistance: number,
    onArrive: (() => void) | null,
    mode: NavigationMode,
    interactionTargetId: string | null,
  ): void {
    state.pendingArrival = null;
    state.path = path;
    state.mode = mode;
    state.interactionTargetId = interactionTargetId;
    state.arrivalDistance = Math.max(WAYPOINT_REACHED_DISTANCE, arrivalDistance);
    state.onArrive = onArrive;
    state.waypointIndex = 0;
    state.target = path[path.length - 1] ?? null;
    state.lastDistance = Number.POSITIVE_INFINITY;
    state.lastProgressAt = scene.time.now;
    if (state.target) {
      this.showTargetMarker(scene, state, state.target);
    }
  }

  public cancelNavigationForResidentCollision(
    scene: Phaser.Scene,
    residentTargetId: string,
  ): { cancelled: boolean; onArrive: (() => void) | null } {
    const state = this.states.get(scene);
    if (!state || state.path.length === 0) {
      return { cancelled: false, onArrive: null };
    }

    const onArrive =
      state.mode === 'interaction' && state.interactionTargetId === residentTargetId
        ? state.onArrive
        : null;
    this.cancel(state);
    return { cancelled: true, onArrive };
  }

  private showTargetMarker(scene: Phaser.Scene, state: NavigationState, target: MapPoint): void {
    state.marker?.destroy(true);

    const ring = scene.add.circle(0, 0, 19, 0xfff3a6, 0.24).setStrokeStyle(3, 0xffe27d, 0.92);
    const sparkle = scene.add
      .text(0, -1, '✦', {
        color: '#fff8cf',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '25px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    state.marker = scene.add.container(target.x, target.y, [ring, sparkle]).setDepth(19);

    scene.tweens.add({
      targets: state.marker,
      scale: 1.18,
      alpha: 0.72,
      duration: 430,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
  }

  private cancel(state: NavigationState, destroyMarker = true): void {
    state.pendingArrival = null;
    state.path = [];
    state.mode = 'ground';
    state.arrivalDistance = WAYPOINT_REACHED_DISTANCE;
    state.onArrive = null;
    state.interactionTargetId = null;
    state.waypointIndex = 0;
    state.target = null;
    state.lastDistance = Number.POSITIVE_INFINITY;
    if (destroyMarker) {
      state.marker?.destroy(true);
      state.marker = null;
    }
  }
}

let browserClickToMoveManager: ClickToMoveManager | null = null;

export function getClickToMoveManager(game: Phaser.Game): ClickToMoveManager {
  browserClickToMoveManager ??= new ClickToMoveManager(game);
  return browserClickToMoveManager;
}
