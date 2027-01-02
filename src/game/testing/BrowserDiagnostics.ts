import { showWorldTour } from './SunbeamHomeTour';
import { isPagesPreviewHost } from '../config/pagesPreviewHost';
import Phaser from 'phaser';
import {
  type FramePerformanceSnapshot,
  summariseFrameDurations,
} from '../performance/FramePerformance';
import { getPaintedUnicornArt } from '../player/PaintedUnicornRuntime';
import { getPlayerEntityFacing } from '../player/PlayerEntity';
import { selectRaceCourse } from '../racing/RaceCourse';
import { SCENE_MANIFEST, ensureSceneRegistered } from '../scenes/SceneManifest';

const MAX_EVENTS = 240;
const MAX_FRAME_SAMPLES = 180;
const LONG_FRAME_MS = 50;

export interface DiagnosticObjectSnapshot {
  type: string;
  name: string;
  text: string | null;
  textureKey: string | null;
  paintedUnicorn: boolean;
  x: number;
  y: number;
  displayWidth: number;
  displayHeight: number;
  boundsX: number;
  boundsY: number;
  boundsWidth: number;
  boundsHeight: number;
  depth: number;
  alpha: number;
  visible: boolean;
  effectiveVisible: boolean;
  active: boolean;
  scrollFactorX: number;
  scrollFactorY: number;
  interactive: boolean;
  flipX: boolean;
  playerFacing: string | null;
  authoritativeFacing: string | null;
  bodyX: number | null;
  bodyY: number | null;
  bodyWidth: number | null;
  bodyHeight: number | null;
}

export interface DiagnosticSceneState {
  raceStarted: boolean | null;
  raceFinished: boolean | null;
  raceProgress: number | null;
  raceGrounded: boolean | null;
  raceHitObstacleCount: number | null;
  raceCollectedCount: number | null;
  raceUsedShortcutCount: number | null;
  racePlayerFinishPlace: number | null;
  raceElapsedMs: number | null;
  forwardControlMultiplier: number | null;
}

export interface DiagnosticSceneSnapshot {
  key: string;
  camera: {
    scrollX: number;
    scrollY: number;
    width: number;
    height: number;
    worldX: number;
    worldY: number;
    worldWidth: number;
    worldHeight: number;
  };
  state: DiagnosticSceneState;
  objects: DiagnosticObjectSnapshot[];
}

export type BrowserDiagnosticEventKind =
  | 'scene-state'
  | 'scene-registered'
  | 'interaction'
  | 'runtime-error'
  | 'unhandled-rejection'
  | 'renderer-context-lost'
  | 'renderer-context-restored'
  | 'long-frame';

export interface BrowserDiagnosticEvent {
  atMs: number;
  kind: BrowserDiagnosticEventKind;
  sceneKey: string | null;
  detail: string;
}

export interface DiagnosticSceneHealthSnapshot {
  key: string;
  lifecycleState: 'active' | 'paused' | 'sleeping' | 'visible' | 'inactive';
  objectCount: number;
  timerCount: number | null;
  tweenCount: number | null;
}

export interface BrowserDiagnosticHealthSnapshot {
  heartbeatAgeMs: number;
  lastFrameMs: number;
  recentFrameCount: number;
  recentLongFrameCount: number;
  worstRecentFrameMs: number;
  scenes: DiagnosticSceneHealthSnapshot[];
  lastInteraction: BrowserDiagnosticEvent | null;
  lastError: BrowserDiagnosticEvent | null;
  rendererContextLost: boolean;
  memory: {
    usedJSHeapSize: number;
    totalJSHeapSize: number;
    jsHeapSizeLimit: number;
  } | null;
}

export interface BrowserDiagnosticSnapshot {
  width: number;
  height: number;
  activeScenes: string[];
  scenes: DiagnosticSceneSnapshot[];
  health: BrowserDiagnosticHealthSnapshot;
}

export interface BrowserDiagnosticsApi {
  snapshot(): BrowserDiagnosticSnapshot;
  sceneState(sceneKey: string): DiagnosticSceneState | null;
  namedVisibleObjectPositions(sceneKey: string, objectName: string): { x: number; y: number }[];
  namedObjects(
    sceneKey: string,
    objectName: string,
  ): { width: number; height: number; objects: DiagnosticObjectSnapshot[] };
  performance(): FramePerformanceSnapshot;
  events(): readonly BrowserDiagnosticEvent[];
  resetPerformance(): void;
  clearEvents(): void;
  startScene(sceneKey: string, data?: object, keepExplorationHud?: boolean): void;
  selectRaceCourse(courseId: string): void;
  primeRainbowDiscTiming(): void;
  rainbowDiscMatchState(): {
    mode: string;
    phase: string;
    selectedReceiver: number;
    openLane: number | null;
    possession: number;
    playerScore: number;
    oppositionScore: number;
    actionLocked: boolean;
    timingActive: boolean;
    defenceCueLane: number | null;
    practiceThrows: number;
  };
  arcadeSpriteMotion(
    sceneKey: string,
    objectName: string,
  ): {
    x: number;
    y: number;
    speed: number;
    textureKey: string;
    camera: { worldX: number; worldY: number; worldWidth: number; worldHeight: number };
  } | null;
  arcadeSpriteVelocity(sceneKey: string, objectName: string): { x: number; y: number };
  setArcadeSpritePosition(sceneKey: string, objectName: string, x: number, y: number): void;
}

interface InspectableProperties {
  x?: number;
  y?: number;
  displayWidth?: number;
  displayHeight?: number;
  depth?: number;
  alpha?: number;
  visible?: boolean;
  active?: boolean;
  scrollFactorX?: number;
  scrollFactorY?: number;
  flipX?: boolean;
  text?: string;
  texture?: { key?: string };
  input?: { enabled?: boolean } | null;
}

type InspectableGameObject = Phaser.GameObjects.GameObject & InspectableProperties;

type InspectableContainer = Phaser.GameObjects.GameObject & {
  list?: Phaser.GameObjects.GameObject[];
};

interface InspectableSceneRuntime {
  raceStarted?: unknown;
  primeDiagnosticSuccessfulTiming?: () => void;
  getDiagnosticMatchState?: () => ReturnType<BrowserDiagnosticsApi['rainbowDiscMatchState']>;
  playerFinishPlace?: unknown;
  elapsedMs?: unknown;
  runState?: {
    forwardControlMultiplier?: unknown;
    hitObstacleIds?: unknown;
    collectedIds?: unknown;
    usedShortcutIds?: unknown;
    movement?: {
      finished?: unknown;
      progress?: unknown;
      grounded?: unknown;
    };
  };
}

interface InspectableClock {
  getAllEvents?: () => unknown[];
}

interface InspectableTweenManager {
  getAllTweens?: () => unknown[];
}

interface PerformanceWithMemory extends Performance {
  memory?: {
    usedJSHeapSize?: number;
    totalJSHeapSize?: number;
    jsHeapSizeLimit?: number;
  };
}

function finite(value: number | undefined, fallback = 0): number {
  return Number.isFinite(value) ? (value ?? fallback) : fallback;
}

function snapshotObject(
  gameObject: Phaser.GameObjects.GameObject,
  ancestorsVisible = true,
): DiagnosticObjectSnapshot {
  const object = gameObject as InspectableGameObject;
  const playerFacing =
    gameObject instanceof Phaser.Physics.Arcade.Sprite ? gameObject.getData('player-facing') : null;
  const authoritativeFacing =
    gameObject instanceof Phaser.Physics.Arcade.Sprite ? getPlayerEntityFacing(gameObject) : null;
  const arcadeBody =
    (gameObject instanceof Phaser.Physics.Arcade.Sprite ||
      gameObject instanceof Phaser.Physics.Arcade.Image) &&
    (gameObject.body instanceof Phaser.Physics.Arcade.Body ||
      gameObject.body instanceof Phaser.Physics.Arcade.StaticBody)
      ? gameObject.body
      : null;
  const nativeBounds =
    'getBounds' in object && typeof object.getBounds === 'function' ? object.getBounds() : null;
  const fittedBounds = gameObject.getData('art-rendered-bounds') as
    | { x: number; y: number; width: number; height: number }
    | undefined;
  const bounds = fittedBounds ?? nativeBounds;
  return {
    type: gameObject.type ?? gameObject.constructor.name,
    name: gameObject.name,
    text: typeof object.text === 'string' ? object.text : null,
    textureKey: typeof object.texture?.key === 'string' ? object.texture.key : null,
    paintedUnicorn:
      (gameObject instanceof Phaser.GameObjects.Sprite ||
        gameObject instanceof Phaser.GameObjects.Image) &&
      Boolean(getPaintedUnicornArt(gameObject.scene)?.isPaintedUnicornTexture(gameObject.texture)),
    x: finite(object.x),
    y: finite(object.y),
    displayWidth: Math.max(0, finite(object.displayWidth)),
    displayHeight: Math.max(0, finite(object.displayHeight)),
    boundsX: finite(bounds?.x),
    boundsY: finite(bounds?.y),
    boundsWidth: Math.max(0, finite(bounds?.width)),
    boundsHeight: Math.max(0, finite(bounds?.height)),
    depth: finite(object.depth),
    alpha: finite(object.alpha, 1),
    visible: object.visible ?? true,
    effectiveVisible: ancestorsVisible && (object.visible ?? true) && finite(object.alpha, 1) > 0,
    active: object.active ?? true,
    scrollFactorX: finite(object.scrollFactorX, 1),
    scrollFactorY: finite(object.scrollFactorY, 1),
    interactive: object.input?.enabled === true,
    flipX: object.flipX ?? false,
    playerFacing: typeof playerFacing === 'string' ? playerFacing : null,
    authoritativeFacing,
    bodyX: arcadeBody ? arcadeBody.x : null,
    bodyY: arcadeBody ? arcadeBody.y : null,
    bodyWidth: arcadeBody ? arcadeBody.width : null,
    bodyHeight: arcadeBody ? arcadeBody.height : null,
  };
}

function snapshotObjects(
  gameObjects: readonly Phaser.GameObjects.GameObject[],
): DiagnosticObjectSnapshot[] {
  const snapshots: DiagnosticObjectSnapshot[] = [];

  const visit = (gameObject: Phaser.GameObjects.GameObject, ancestorsVisible = true): void => {
    const snapshot = snapshotObject(gameObject, ancestorsVisible);
    snapshots.push(snapshot);
    if (gameObject.type !== 'Container') {
      return;
    }

    const container = gameObject as InspectableContainer;
    for (const child of container.list ?? []) {
      visit(child, snapshot.effectiveVisible);
    }
  };

  for (const gameObject of gameObjects) {
    visit(gameObject);
  }
  return snapshots;
}

function snapshotSceneState(scene: Phaser.Scene): DiagnosticSceneState {
  const runtime = scene as unknown as InspectableSceneRuntime;
  const hitObstacleIds = Array.isArray(runtime.runState?.hitObstacleIds)
    ? runtime.runState.hitObstacleIds
    : null;
  const collectedIds = Array.isArray(runtime.runState?.collectedIds)
    ? runtime.runState.collectedIds
    : null;
  const usedShortcutIds = Array.isArray(runtime.runState?.usedShortcutIds)
    ? runtime.runState.usedShortcutIds
    : null;

  return {
    raceStarted: typeof runtime.raceStarted === 'boolean' ? runtime.raceStarted : null,
    raceFinished:
      typeof runtime.runState?.movement?.finished === 'boolean'
        ? runtime.runState.movement.finished
        : null,
    raceProgress:
      typeof runtime.runState?.movement?.progress === 'number'
        ? runtime.runState.movement.progress
        : null,
    raceGrounded:
      typeof runtime.runState?.movement?.grounded === 'boolean'
        ? runtime.runState.movement.grounded
        : null,
    raceHitObstacleCount: hitObstacleIds?.length ?? null,
    raceCollectedCount: collectedIds?.length ?? null,
    raceUsedShortcutCount: usedShortcutIds?.length ?? null,
    racePlayerFinishPlace:
      typeof runtime.playerFinishPlace === 'number' ? runtime.playerFinishPlace : null,
    raceElapsedMs: typeof runtime.elapsedMs === 'number' ? runtime.elapsedMs : null,
    forwardControlMultiplier:
      typeof runtime.runState?.forwardControlMultiplier === 'number'
        ? runtime.runState.forwardControlMultiplier
        : null,
  };
}

function snapshotScene(scene: Phaser.Scene): DiagnosticSceneSnapshot {
  const camera = scene.cameras.main;
  return {
    key: scene.scene.key,
    camera: {
      scrollX: camera.scrollX,
      scrollY: camera.scrollY,
      width: camera.width,
      height: camera.height,
      worldX: camera.worldView.x,
      worldY: camera.worldView.y,
      worldWidth: camera.worldView.width,
      worldHeight: camera.worldView.height,
    },
    state: snapshotSceneState(scene),
    objects: snapshotObjects(scene.children.list),
  };
}

function sceneLifecycleState(scene: Phaser.Scene): DiagnosticSceneHealthSnapshot['lifecycleState'] {
  if (scene.scene.isActive()) {
    return 'active';
  }
  if (scene.scene.isPaused()) {
    return 'paused';
  }
  if (scene.scene.isSleeping()) {
    return 'sleeping';
  }
  if (scene.scene.isVisible()) {
    return 'visible';
  }
  return 'inactive';
}

function safeCount(callback: (() => unknown[]) | undefined): number | null {
  if (!callback) {
    return null;
  }
  try {
    return callback().length;
  } catch {
    return null;
  }
}

function snapshotSceneHealth(scene: Phaser.Scene): DiagnosticSceneHealthSnapshot {
  const clock = scene.time as unknown as InspectableClock;
  const tweenManager = scene.tweens as unknown as InspectableTweenManager;
  return {
    key: scene.scene.key,
    lifecycleState: sceneLifecycleState(scene),
    objectCount: scene.children.list.length,
    timerCount: safeCount(clock.getAllEvents?.bind(scene.time)),
    tweenCount: safeCount(tweenManager.getAllTweens?.bind(scene.tweens)),
  };
}

function describeUnknown(value: unknown): string {
  if (value instanceof Error) {
    return `${value.name}: ${value.message}`;
  }
  if (typeof value === 'string') {
    return value;
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function installBrowserDiagnostics(game: Phaser.Game): BrowserDiagnosticsApi | null {
  if (new URLSearchParams(globalThis.location.search).get('diagnostics') !== '1') {
    return null;
  }

  const existing = (
    globalThis as typeof globalThis & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
    }
  ).__UNICORN_VALLEY_DIAGNOSTICS__;
  if (existing) {
    return existing;
  }

  const frameDurations: number[] = [];
  const events: BrowserDiagnosticEvent[] = [];
  const knownSceneStates = new Map<string, DiagnosticSceneHealthSnapshot['lifecycleState']>();
  const knownSceneKeys = new Set<string>();
  let lastFrameAt = performance.now();
  let lastHeartbeatAt = lastFrameAt;
  let lastInteraction: BrowserDiagnosticEvent | null = null;
  let lastError: BrowserDiagnosticEvent | null = null;
  let rendererContextLost = false;

  const pushEvent = (
    kind: BrowserDiagnosticEventKind,
    detail: string,
    sceneKey: string | null = null,
  ): BrowserDiagnosticEvent => {
    const event: BrowserDiagnosticEvent = {
      atMs: performance.now(),
      kind,
      sceneKey,
      detail: detail.slice(0, 420),
    };
    if (events.length >= MAX_EVENTS) {
      events.shift();
    }
    events.push(event);
    return event;
  };

  const sampleSceneStates = (): void => {
    for (const [key, scene] of Object.entries(game.scene.keys)) {
      if (!knownSceneKeys.has(key)) {
        knownSceneKeys.add(key);
        pushEvent('scene-registered', 'Scene registered', key);
      }
      const nextState = sceneLifecycleState(scene);
      const previousState = knownSceneStates.get(key);
      if (previousState !== nextState) {
        knownSceneStates.set(key, nextState);
        pushEvent('scene-state', `${previousState ?? 'unseen'} -> ${nextState}`, key);
      }
    }
  };

  const recordFrame = (): void => {
    const now = performance.now();
    const delta = now - lastFrameAt;
    lastFrameAt = now;
    lastHeartbeatAt = now;
    if (Number.isFinite(delta) && delta > 0) {
      if (frameDurations.length >= MAX_FRAME_SAMPLES) {
        frameDurations.shift();
      }
      frameDurations.push(delta);
      if (delta > LONG_FRAME_MS) {
        pushEvent('long-frame', `${delta.toFixed(1)} ms`);
      }
    }
    sampleSceneStates();
  };

  const recordPointer = (event: PointerEvent): void => {
    lastInteraction = pushEvent(
      'interaction',
      `pointer ${Math.round(event.clientX)},${Math.round(event.clientY)}`,
    );
  };
  const recordKey = (event: KeyboardEvent): void => {
    lastInteraction = pushEvent('interaction', `key ${event.key}`);
  };
  const recordError = (event: ErrorEvent): void => {
    lastError = pushEvent(
      'runtime-error',
      event.error ? describeUnknown(event.error) : event.message || 'Unknown runtime error',
    );
  };
  const recordRejection = (event: PromiseRejectionEvent): void => {
    lastError = pushEvent('unhandled-rejection', describeUnknown(event.reason));
  };

  const canvas = game.canvas;
  const onContextLost = (event: Event): void => {
    rendererContextLost = true;
    pushEvent('renderer-context-lost', 'Canvas/WebGL context lost');
    if (event.cancelable) {
      event.preventDefault();
    }
  };
  const onContextRestored = (): void => {
    rendererContextLost = false;
    pushEvent('renderer-context-restored', 'Canvas/WebGL context restored');
  };

  const healthSnapshot = (): BrowserDiagnosticHealthSnapshot => {
    const now = performance.now();
    const memory = (performance as PerformanceWithMemory).memory;
    return {
      heartbeatAgeMs: Math.max(0, now - lastHeartbeatAt),
      lastFrameMs: frameDurations.at(-1) ?? 0,
      recentFrameCount: frameDurations.length,
      recentLongFrameCount: frameDurations.filter((duration) => duration > LONG_FRAME_MS).length,
      worstRecentFrameMs: frameDurations.length > 0 ? Math.max(...frameDurations) : 0,
      scenes: Object.values(game.scene.keys).map(snapshotSceneHealth),
      lastInteraction,
      lastError,
      rendererContextLost,
      memory:
        memory &&
        Number.isFinite(memory.usedJSHeapSize) &&
        Number.isFinite(memory.totalJSHeapSize) &&
        Number.isFinite(memory.jsHeapSizeLimit)
          ? {
              usedJSHeapSize: memory.usedJSHeapSize ?? 0,
              totalJSHeapSize: memory.totalJSHeapSize ?? 0,
              jsHeapSizeLimit: memory.jsHeapSizeLimit ?? 0,
            }
          : null,
    };
  };

  game.events.on(Phaser.Core.Events.POST_STEP, recordFrame);
  globalThis.addEventListener('pointerdown', recordPointer, { passive: true });
  globalThis.addEventListener('keydown', recordKey);
  globalThis.addEventListener('error', recordError);
  globalThis.addEventListener('unhandledrejection', recordRejection);
  canvas?.addEventListener('webglcontextlost', onContextLost);
  canvas?.addEventListener('webglcontextrestored', onContextRestored);
  sampleSceneStates();

  const api: BrowserDiagnosticsApi = {
    snapshot: () => {
      const activeScenes = game.scene.getScenes(true);
      return {
        width: Number(game.config.width),
        height: Number(game.config.height),
        activeScenes: activeScenes.map((scene) => scene.scene.key),
        scenes: activeScenes.map(snapshotScene),
        health: healthSnapshot(),
      };
    },
    sceneState: (sceneKey) => {
      const scene = game.scene.getScene(sceneKey);
      return scene?.scene.isActive() ? snapshotSceneState(scene) : null;
    },
    performance: () => summariseFrameDurations(frameDurations),
    events: () => [...events],
    resetPerformance: () => {
      frameDurations.length = 0;
      lastFrameAt = performance.now();
      lastHeartbeatAt = lastFrameAt;
    },
    clearEvents: () => {
      events.length = 0;
      knownSceneKeys.clear();
      knownSceneStates.clear();
      lastInteraction = null;
      lastError = null;
      sampleSceneStates();
    },
    startScene: async (sceneKey, data, keepExplorationHud = false) => {
      if (!game.scene.keys[sceneKey]) {
        const entry = SCENE_MANIFEST.find((candidate) => candidate.key === sceneKey);
        if (!entry || entry.loadBoundary === 'startup') {
          throw new Error(`Cannot start diagnostic scene ${sceneKey}: scene is not registered.`);
        }
        const SceneConstructor = await entry.load();
        if (!game.scene.keys[sceneKey]) {
          game.scene.add(sceneKey, SceneConstructor, false);
        }
      }
      for (const activeScene of game.scene.getScenes(true)) {
        if (activeScene.scene.key !== sceneKey) {
          game.scene.stop(activeScene.scene.key);
        }
      }
      game.scene.start(sceneKey, data);
      if (keepExplorationHud && game.scene.keys.ExplorationHudOverlayScene) {
        game.scene.start('ExplorationHudOverlayScene');
      }
    },
    selectRaceCourse: (courseId) => {
      selectRaceCourse(courseId);
    },
    primeRainbowDiscTiming: () => {
      const scene = game.scene.getScene('RainbowDiscActivityScene') as Phaser.Scene &
        InspectableSceneRuntime;
      if (!scene?.scene.isActive() || !scene.primeDiagnosticSuccessfulTiming) {
        throw new Error('Rainbow Disc diagnostic timing is unavailable.');
      }
      scene.primeDiagnosticSuccessfulTiming();
    },
    rainbowDiscMatchState: () => {
      const scene = game.scene.getScene('RainbowDiscActivityScene') as Phaser.Scene &
        InspectableSceneRuntime;
      if (!scene?.scene.isActive() || !scene.getDiagnosticMatchState) {
        throw new Error('Rainbow Disc match diagnostics are unavailable.');
      }
      return scene.getDiagnosticMatchState();
    },
    // Position-only observation retains the snapshot's matching-object count and
    // own visible flag, including nested containers, without allocating bounds,
    // texture/facing, health or other snapshots on each animation frame.
    namedVisibleObjectPositions: (sceneKey, objectName) => {
      const scene = game.scene.getScene(sceneKey);
      if (!scene?.scene.isActive()) return [];
      const result: { x: number; y: number }[] = [];
      const visit = (object: Phaser.GameObjects.GameObject): void => {
        const inspectable = object as InspectableGameObject;
        if (object.name === objectName && (inspectable.visible ?? true)) {
          result.push({ x: finite(inspectable.x), y: finite(inspectable.y) });
        }
        if (object.type === 'Container') {
          for (const child of (object as InspectableContainer).list ?? []) visit(child);
        }
      };
      for (const object of scene.children.list) visit(object);
      return result;
    },
    // Same traversal and object snapshot semantics as snapshot(), restricted to
    // one name so polling and click projection don't serialize every tree/plant.
    namedObjects: (sceneKey, objectName) => {
      const scene = game.scene.getScene(sceneKey);
      const objects: DiagnosticObjectSnapshot[] = [];
      const visit = (gameObject: Phaser.GameObjects.GameObject, ancestorsVisible = true): void => {
        const object = gameObject as InspectableGameObject;
        if (gameObject.name === objectName)
          objects.push(snapshotObject(gameObject, ancestorsVisible));
        if (gameObject.type !== 'Container') return;
        const effectiveVisible =
          ancestorsVisible && (object.visible ?? true) && finite(object.alpha, 1) > 0;
        for (const child of (gameObject as InspectableContainer).list ?? [])
          visit(child, effectiveVisible);
      };
      if (scene?.scene.isActive()) for (const object of scene.children.list) visit(object);
      return { width: Number(game.config.width), height: Number(game.config.height), objects };
    },
    // Read a single rendered sprite without traversing every object in the scene.
    arcadeSpriteMotion: (sceneKey, objectName) => {
      const scene = game.scene.getScene(sceneKey);
      if (!scene?.scene.isActive()) return null;
      const object = scene.children.getByName(objectName);
      if (!(object instanceof Phaser.Physics.Arcade.Sprite)) return null;
      const body = object.body;
      if (!(body instanceof Phaser.Physics.Arcade.Body)) return null;
      const view = scene.cameras.main.worldView;
      return {
        x: object.x,
        y: object.y,
        speed: Math.hypot(body.velocity.x, body.velocity.y),
        textureKey: object.texture.key,
        camera: {
          worldX: view.x,
          worldY: view.y,
          worldWidth: view.width,
          worldHeight: view.height,
        },
      };
    },
    arcadeSpriteVelocity: (sceneKey, objectName) => {
      const scene = game.scene.getScene(sceneKey);
      if (!scene?.scene.isActive()) {
        throw new Error(
          `Cannot inspect ${objectName}: diagnostic scene ${sceneKey} is not active.`,
        );
      }
      const object = scene.children.getByName(objectName);
      if (!(object instanceof Phaser.Physics.Arcade.Sprite)) {
        throw new Error(`Cannot inspect ${objectName}: expected an Arcade Sprite in ${sceneKey}.`);
      }
      const body = object.body;
      if (!(body instanceof Phaser.Physics.Arcade.Body)) {
        throw new Error(
          `Cannot inspect ${objectName}: expected a dynamic Arcade body in ${sceneKey}.`,
        );
      }
      return { x: body.velocity.x, y: body.velocity.y };
    },
    setArcadeSpritePosition: (sceneKey, objectName, x, y) => {
      const scene = game.scene.getScene(sceneKey);
      if (!scene?.scene.isActive()) {
        throw new Error(
          `Cannot position ${objectName}: diagnostic scene ${sceneKey} is not active.`,
        );
      }
      const object = scene.children.getByName(objectName);
      if (!(object instanceof Phaser.Physics.Arcade.Sprite)) {
        throw new Error(`Cannot position ${objectName}: expected an Arcade Sprite in ${sceneKey}.`);
      }
      const body = object.body;
      if (!(body instanceof Phaser.Physics.Arcade.Body)) {
        throw new Error(
          `Cannot position ${objectName}: expected a dynamic Arcade body in ${sceneKey}.`,
        );
      }
      object.setVelocity(0, 0);
      body.reset(x, y);
    },
  };

  const diagnosticsGlobal = globalThis as typeof globalThis & {
    __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
  };
  diagnosticsGlobal.__UNICORN_VALLEY_DIAGNOSTICS__ = api;

  // Preview links start once from the title. Never grant the door flag or change the wallet.
  const query = new URLSearchParams(globalThis.location.search);
  const visit = query.get('visit');
  const previewHost = isPagesPreviewHost(globalThis.location.hostname);
  const cove = visit === 'shell-cove' && query.get('scene') === 'beach';
  const garden = visit === 'willow-garden' && query.get('scene') === 'village';
  if (
    (import.meta.env.DEV || previewHost) &&
    query.get('diagnostics') === '1' &&
    (cove || garden || (visit === 'moonflowers' && query.get('scene') === 'glade'))
  ) {
    const [sceneKey, x, y] = cove
      ? (['StarlightBeachScene', 855, 925] as const)
      : garden
        ? (['SunbeamVillageScene', 625, 1420] as const)
        : (['MoonflowerGladeScene', 2115, 1260] as const);
    const visitField = () => {
      if (!game.scene.isActive(sceneKey)) return;
      game.events.off(Phaser.Core.Events.POST_STEP, visitField);
      api.setArcadeSpritePosition(sceneKey, 'world-player-unicorn', x, y);
      if (garden && query.get('tour') === 'village') showWorldTour(game, api, 'village');
      if (visit === 'moonflowers' && query.get('tour') === 'cottage')
        showWorldTour(game, api, 'cottage');
      if (visit === 'moonflowers' && query.get('tour') === '1') showWorldTour(game, api, 'glade');
    };
    game.events.on(Phaser.Core.Events.POST_STEP, visitField);
    game.events.once(Phaser.Core.Events.DESTROY, () =>
      game.events.off(Phaser.Core.Events.POST_STEP, visitField),
    );
  }
  if (
    (import.meta.env.DEV || previewHost) &&
    !query.has('scene') &&
    (((visit === 'homes' ||
      visit === 'woods' ||
      visit === 'brook' ||
      visit === 'meadow' ||
      visit === 'finale' ||
      visit === 'bakery' ||
      visit === 'coral') &&
      query.get('diagnostics') === '1') ||
      visit === 'salon' ||
      visit === 'hornsmith' ||
      visit === 'grotto')
  ) {
    const enterPreview = () => {
      if (!game.scene.isActive('TitleScene')) return;
      game.events.off(Phaser.Core.Events.POST_STEP, enterPreview);
      if (visit === 'homes' || visit === 'woods' || visit === 'brook' || visit === 'meadow') {
        showWorldTour(game, api, visit);
      } else if (visit === 'finale') {
        const place = Number(query.get('place') ?? 1);
        if ([1, 2, 3, 4].includes(place))
          void api.startScene('GrandFinalRaceScene', { previewPlace: place });
      } else if (visit === 'coral') {
        void ensureSceneRegistered(game, 'StarlightBeachScene').then(() =>
          api.startScene(
            'CoralBeachcombingActivityScene',
            { previewPicture: Number(query.get('picture')) },
            true,
          ),
        );
      } else if (visit === 'bakery' && query.get('tour') === 'shops') {
        showWorldTour(game, api, 'shops');
      } else if (visit === 'bakery') {
        api.startScene('VillageInteriorScene', { interiorId: 'bakery', previewSale: true }, true);
      } else if (visit === 'grotto') {
        api.startScene('CrystalGrottoScene', {}, true);
      } else {
        api.startScene('VillageInteriorScene', { service: visit }, true);
      }
    };
    game.events.on(Phaser.Core.Events.POST_STEP, enterPreview);
  }

  game.events.once(Phaser.Core.Events.DESTROY, () => {
    game.events.off(Phaser.Core.Events.POST_STEP, recordFrame);
    globalThis.removeEventListener('pointerdown', recordPointer);
    globalThis.removeEventListener('keydown', recordKey);
    globalThis.removeEventListener('error', recordError);
    globalThis.removeEventListener('unhandledrejection', recordRejection);
    canvas?.removeEventListener('webglcontextlost', onContextLost);
    canvas?.removeEventListener('webglcontextrestored', onContextRestored);
  });

  return api;
}
