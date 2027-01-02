import Phaser from 'phaser';
import { getWorldConversationPresenter } from '../dialogue/WorldConversationPresenter';
import { gameEventBus } from '../events/GameEventBus';
import { getClickToMoveManager } from '../input/ClickToMoveManager';
import { InputController } from '../input/InputController';
import { hasHeldExplorationMovementInput } from '../input/KeyboardInputAdapter';
import { PointerTouchInputAdapter } from '../input/PointerTouchInputAdapter';
import { getWalkableWorldPlayer } from '../player/PlayerEntity';
import { InteractionPrompt } from '../ui/InteractionPrompt';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import { WORLD_PLAYER_NAME } from '../world/WorldTraversalPolishManager';
import {
  isInteractionActivationSuppressed,
  isInteractionModalActive,
} from './InteractionModalState';
import type { InteractionTarget } from './InteractionTarget';
import { matchesDoorDirection } from './DoorMovementIntent';
import { isWorldDoorTransitionActive, runWorldDoorTransition } from './WorldDoorTransition';
import {
  getInteractionApproachPosition,
  getInteractionTargetPosition,
  isInteractionTargetAvailable,
  isInteractionTargetEligible,
  selectAutomaticInteractionTarget,
  selectInteractionTarget,
  selectWalkThroughInteractionTarget,
} from './InteractionTargeting';
import { getSceneInteractionRegistry } from './SceneInteractionRegistry';
import { WalkThroughCrossingTracker } from './WalkThroughCrossingTracker';
import { WorldInteractionAffordanceLayer } from './WorldInteractionAffordance';

interface Point {
  x: number;
  y: number;
}

interface SceneCoordinatorState {
  scene: Phaser.Scene;
  pointer: PointerTouchInputAdapter;
  input: InputController;
  prompt: InteractionPrompt;
  affordances: WorldInteractionAffordanceLayer;
  retainedTargetId: string | null;
  preferredTargetId: string | null;
  automaticTargetId: string | null;
  walkThrough: WalkThroughCrossingTracker;
  pendingOccupiedDoorId: string | null;
  directZones: Map<string, Phaser.GameObjects.Zone>;
  wasDialogueBlocking: boolean;
}

function findPlayer(scene: Phaser.Scene): Point | null {
  const named = scene.children.getByName(WORLD_PLAYER_NAME) as
    | (Phaser.GameObjects.GameObject & Partial<Point>)
    | null;
  if (named && typeof named.x === 'number' && typeof named.y === 'number') {
    return { x: named.x, y: named.y };
  }

  const fallback = scene.children.list.find((object) => {
    const candidate = object as Phaser.GameObjects.GameObject &
      Partial<Point> & { texture?: { key?: string } };
    return (
      typeof candidate.x === 'number' &&
      typeof candidate.y === 'number' &&
      candidate.texture?.key?.startsWith('player-unicorn')
    );
  }) as (Phaser.GameObjects.GameObject & Point) | undefined;

  return fallback ? { x: fallback.x, y: fallback.y } : null;
}

function isDialogueBlocking(scene: Phaser.Scene): boolean {
  if (isInteractionModalActive(scene) || isWorldDoorTransitionActive(scene)) {
    return true;
  }
  const panel = scene.children.getByName('dialogue-production-panel');
  return panel instanceof Phaser.GameObjects.Rectangle && panel.visible;
}

function isEditableKeyboardTarget(target: EventTarget | null): boolean {
  const element = target as {
    tagName?: string;
    isContentEditable?: boolean;
  } | null;
  const tagName = element?.tagName?.toUpperCase();
  return (
    tagName === 'INPUT' ||
    tagName === 'TEXTAREA' ||
    tagName === 'SELECT' ||
    element?.isContentEditable === true
  );
}

function isWorldInteractionKey(event: KeyboardEvent): boolean {
  return (
    event.code === 'KeyE' ||
    event.key === 'e' ||
    event.key === 'E' ||
    event.key === 'Enter' ||
    event.code === 'Space' ||
    event.key === ' '
  );
}

export class WorldInteractionCoordinator {
  private readonly states = new Map<string, SceneCoordinatorState>();
  private pendingKeyboardInteraction = false;
  private waitForMovementRelease = false;
  private arrivalQuietFrames = 0;

  public constructor(private readonly game: Phaser.Game) {
    globalThis.addEventListener?.('keydown', this.onKeyDown);
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
    this.game.events.once(Phaser.Core.Events.DESTROY, this.destroy, this);
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (event.repeat || isEditableKeyboardTarget(event.target) || !isWorldInteractionKey(event)) {
      return;
    }

    // The coordinator owns the explicit world-action edge. Core exploration scenes still
    // have keyboard adapters for movement/back/menu actions, and Phaser.JustDown is
    // consumptive across adapters. Capturing the action here prevents those legacy scene
    // adapters from stealing E/Enter/Space before the shared POST_STEP route can see it.
    this.pendingKeyboardInteraction = true;
  };

  private readonly destroy = (): void => {
    globalThis.removeEventListener?.('keydown', this.onKeyDown);
    this.game.events.off(Phaser.Core.Events.POST_STEP, this.update, this);
    for (const state of this.states.values()) {
      this.destroyState(state);
    }
    this.states.clear();
    this.pendingKeyboardInteraction = false;
  };

  private update(): void {
    // Exploration intentionally retains physical keys across a scene start.
    // Down enters the Grotto, whose exit is also Down; residual acceleration
    // also keeps the new player's body moving just after the key is released.
    // Observe every occupied threshold while waiting for a settled arrival.
    if (this.waitForMovementRelease) {
      const velocities = this.game.scene.getScenes(true).flatMap((scene) => {
        const body = getWalkableWorldPlayer(scene)?.sprite.body as
          | Phaser.Physics.Arcade.Body
          | undefined;
        return body ? [body.velocity] : [];
      });
      const quiet =
        !hasHeldExplorationMovementInput() &&
        velocities.length > 0 &&
        velocities.every(({ x, y }) => Math.hypot(x, y) < 5);
      this.arrivalQuietFrames = quiet ? this.arrivalQuietFrames + 1 : 0;
      if (this.arrivalQuietFrames >= 2) {
        this.waitForMovementRelease = false;
        this.arrivalQuietFrames = 0;
      }
    }
    const activeKeys = new Set<string>();
    let keyboardInteractionAvailable = this.pendingKeyboardInteraction;
    // Keyboard interaction is an edge, never a queued future action. If no eligible target
    // exists this frame it is discarded rather than firing later when the player walks near one.
    this.pendingKeyboardInteraction = false;

    for (const scene of this.game.scene.getScenes(true)) {
      const targets = getSceneInteractionRegistry(scene).getTargetSnapshot();
      if (targets.length === 0) {
        continue;
      }

      activeKeys.add(scene.scene.key);
      const state = this.ensureState(scene, targets);
      const consumedKeyboardInteraction = this.refreshState(
        state,
        targets,
        keyboardInteractionAvailable,
      );
      if (consumedKeyboardInteraction) {
        keyboardInteractionAvailable = false;
      }
    }

    for (const [sceneKey, state] of this.states) {
      if (!activeKeys.has(sceneKey) || !state.scene.scene.isActive()) {
        this.destroyState(state);
        this.states.delete(sceneKey);
      }
    }
  }

  private ensureState(
    scene: Phaser.Scene,
    targets: readonly InteractionTarget[],
  ): SceneCoordinatorState {
    const existing = this.states.get(scene.scene.key);
    if (existing?.scene === scene) {
      return existing;
    }
    if (existing) {
      this.destroyState(existing);
    }

    // Legacy region gateways are physical too, but they do not call the
    // coordinator's activate method. On an arriving world scene carrying
    // walk-through targets, inherit the same settle guard before secondary
    // doors can fire. Check actual held keys and first-frame body momentum.
    const arrivingBody = getWalkableWorldPlayer(scene)?.sprite.body as
      | Phaser.Physics.Arcade.Body
      | undefined;
    if (
      arrivingBody &&
      targets.some(({ activationMode }) => activationMode === 'walk-through') &&
      (hasHeldExplorationMovementInput() ||
        Math.hypot(arrivingBody.velocity.x, arrivingBody.velocity.y) >= 5)
    ) {
      this.waitForMovementRelease = true;
      this.arrivalQuietFrames = 0;
    }

    const pointer = new PointerTouchInputAdapter();
    const state: SceneCoordinatorState = {
      scene,
      pointer,
      input: new InputController([pointer]),
      prompt: null as unknown as InteractionPrompt,
      affordances: new WorldInteractionAffordanceLayer(scene),
      retainedTargetId: null,
      preferredTargetId: null,
      automaticTargetId: null,
      walkThrough: new WalkThroughCrossingTracker(),
      pendingOccupiedDoorId: null,
      directZones: new Map(),
      wasDialogueBlocking: false,
    };
    state.prompt = new InteractionPrompt(scene, pointer, (targetId) => {
      state.preferredTargetId = targetId;
    });
    const sceneKey = scene.scene.key;
    this.states.set(sceneKey, state);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.states.get(sceneKey) !== state) return;
      this.states.delete(sceneKey);
      this.destroyState(state);
    });
    return state;
  }

  private refreshState(
    state: SceneCoordinatorState,
    targets: readonly InteractionTarget[],
    keyboardInteractionRequested: boolean,
  ): boolean {
    state.input.update();
    const player = findPlayer(state.scene);
    // An explicit, occupied door tap is a one-frame intent, not a deferred
    // teleport. Consume it even on a subsequently blocked frame.
    const occupiedDoorIntent = state.pendingOccupiedDoorId;
    state.pendingOccupiedDoorId = null;
    const movement = getWalkableWorldPlayer(state.scene)?.sprite.getData('world-movement-intent');
    const navigationTarget = getClickToMoveManager(this.game).getInteractionNavigationTargetId(
      state.scene,
    );
    const dialogueBlocking = isDialogueBlocking(state.scene);
    const blockActivation =
      dialogueBlocking || state.wasDialogueBlocking || isInteractionActivationSuppressed();
    // Track occupancy even when a dialogue is open. A newly available or spawned-on
    // doorway starts disarmed until the player leaves and deliberately crosses again.
    const walkThrough = state.walkThrough.observe(
      player
        ? targets
            .filter(
              (target) =>
                target.activationMode === 'walk-through' && isInteractionTargetAvailable(target),
            )
            .map((target) => {
              const point = getInteractionTargetPosition(target);
              return {
                id: target.id,
                directed:
                  (!navigationTarget || navigationTarget === target.id) &&
                  matchesDoorDirection(target.doorDirection ?? 'up', movement),
                inside:
                  Math.hypot(player.x - point.x, player.y - point.y) <= target.interactionRadius,
              };
            })
        : [],
      !blockActivation && !this.waitForMovementRelease,
    );
    if (!player || dialogueBlocking) {
      state.wasDialogueBlocking = dialogueBlocking;
      state.prompt.setTarget(null);
      state.affordances.sync(targets, null, true);
      state.retainedTargetId = null;
      state.preferredTargetId = null;
      state.automaticTargetId = null;
      state.pointer.setButton('INTERACT', false);
      // Prepare the arriving scene's real hit zones while its loading overlay
      // still blocks all input. The first visible ready frame must accept a
      // deliberate painted-door tap, not treat it as anonymous ground walking.
      this.syncDirectZones(
        state,
        targets,
        isWorldDoorTransitionActive(state.scene) ? player : null,
      );
      return keyboardInteractionRequested;
    }

    const suppressActivationAfterDialogue = state.wasDialogueBlocking;
    state.wasDialogueBlocking = false;

    const selected = selectInteractionTarget(player, targets, {
      preferredTargetId: state.preferredTargetId,
      retainedTargetId: state.retainedTargetId,
      retentionMargin: 18,
    });
    const automatic = selectAutomaticInteractionTarget(player, targets);
    state.preferredTargetId = null;
    state.retainedTargetId = selected?.id ?? null;
    state.prompt.setTarget(selected);
    state.affordances.sync(targets, selected?.id ?? null, false);
    this.syncDirectZones(state, targets, player);

    if (suppressActivationAfterDialogue || isInteractionActivationSuppressed()) {
      state.automaticTargetId = null;
      state.pointer.setButton('INTERACT', false);
      return keyboardInteractionRequested;
    }

    if (walkThrough.size > 0 || (occupiedDoorIntent && !hasHeldExplorationMovementInput())) {
      const currentTargets = getSceneInteractionRegistry(state.scene).getTargetSnapshot();
      const crossing = selectWalkThroughInteractionTarget(
        player,
        currentTargets.filter(
          ({ id }) =>
            walkThrough.has(id) ||
            (id === occupiedDoorIntent && !hasHeldExplorationMovementInput()),
        ),
      );
      if (crossing) {
        this.waitForMovementRelease = hasHeldExplorationMovementInput();
        this.arrivalQuietFrames = 0;
        state.pointer.setButton('INTERACT', false);
        runWorldDoorTransition(state.scene, crossing.label, () =>
          this.activate(state.scene, crossing),
        );
        return keyboardInteractionRequested;
      }
    }

    if (
      automatic &&
      (!automatic.doorDirection || matchesDoorDirection(automatic.doorDirection, movement)) &&
      !this.waitForMovementRelease
    ) {
      if (state.automaticTargetId === automatic.id) {
        return false;
      }

      const registryTargets = getSceneInteractionRegistry(state.scene).getTargetSnapshot();
      const revalidated = selectAutomaticInteractionTarget(player, registryTargets);
      if (!revalidated || revalidated.id !== automatic.id) {
        state.automaticTargetId = null;
        return keyboardInteractionRequested;
      }

      state.automaticTargetId = automatic.id;
      runWorldDoorTransition(state.scene, revalidated.label, () =>
        this.activate(state.scene, revalidated),
      );
      return false;
    }
    state.automaticTargetId = null;

    const pointerInteractionRequested = state.input.justPressed('INTERACT');
    if (!selected || (!pointerInteractionRequested && !keyboardInteractionRequested)) {
      return false;
    }

    const registryTargets = getSceneInteractionRegistry(state.scene).getTargetSnapshot();
    const revalidated = selectInteractionTarget(player, registryTargets, {
      preferredTargetId: selected.id,
      retainedTargetId: selected.id,
      retentionMargin: 0,
    });
    if (!revalidated || revalidated.id !== selected.id) {
      state.retainedTargetId = null;
      state.prompt.setTarget(null);
      return keyboardInteractionRequested;
    }

    this.activate(state.scene, revalidated);
    return keyboardInteractionRequested;
  }

  private syncDirectZones(
    state: SceneCoordinatorState,
    targets: readonly InteractionTarget[],
    player: Point | null,
  ): void {
    const wanted = new Set<string>();
    for (const target of targets) {
      if (
        target.activationMode === 'automatic' ||
        !player ||
        !isInteractionTargetAvailable(target)
      ) {
        continue;
      }
      wanted.add(target.id);
      const position = getInteractionTargetPosition(target);
      const area = target.directArea;
      const zoneX = position.x + (area?.offsetX ?? 0);
      const zoneY = position.y + (area?.offsetY ?? 0);
      let zone = state.directZones.get(target.id);
      if (!zone) {
        zone = state.scene.add
          .zone(zoneX, zoneY, area?.width ?? 126, area?.height ?? 126)
          .setName(area?.name ?? `interaction-direct-zone:${target.id}`)
          // World hit zones must remain below fixed HUD controls. Equal-depth zones are created
          // after the HUD and can otherwise steal taps from controls such as Cottage Done.
          .setDepth(108)
          .setData('interaction-direct-zone', true)
          .setInteractive({ useHandCursor: true });
        zone.on('pointerdown', () => {
          if (isDialogueBlocking(state.scene)) {
            return;
          }

          const currentPlayer = findPlayer(state.scene);
          const currentTarget = getSceneInteractionRegistry(state.scene)
            .getTargetSnapshot()
            .find((candidate) => candidate.id === target.id);
          if (!currentPlayer || !currentTarget || !isInteractionTargetAvailable(currentTarget)) {
            return;
          }

          if (currentTarget.activationMode === 'walk-through') {
            // Never call the transition on a tap or arrival callback. The same narrow
            // physical crossing used by keyboard/touch movement owns activation.
            const navigationAccepted = getClickToMoveManager(this.game).navigateToInteraction(
              state.scene,
              currentTarget.id,
              getInteractionTargetPosition(currentTarget),
              22,
              () => {
                // A deliberate tap on the actual painted doorway is allowed only
                // after reaching its physical threshold, even from a lateral path.
                const arrived = findPlayer(state.scene);
                if (
                  arrived &&
                  selectWalkThroughInteractionTarget(arrived, [currentTarget]) &&
                  !hasHeldExplorationMovementInput()
                ) {
                  state.pendingOccupiedDoorId = currentTarget.id;
                }
              },
              {
                direction: currentTarget.doorDirection ?? 'up',
                radius: currentTarget.interactionRadius,
              },
            );
            // A new deliberate, accepted door click after releasing every carried key
            // replaces inherited arrival motion. Do not suppress its crossing
            // merely because pointer navigation starts before velocity settles.
            if (navigationAccepted && !hasHeldExplorationMovementInput()) {
              this.waitForMovementRelease = false;
              this.arrivalQuietFrames = 0;
              // A held-key arrival can already have placed the feet inside
              // this exact real doorway. An explicit new tap on that same
              // reachable door is a deliberate in-place arrival. Never
              // accept a remote target or an intent with a held key.
              if (selectWalkThroughInteractionTarget(currentPlayer, [currentTarget])) {
                state.pendingOccupiedDoorId = currentTarget.id;
              }
            }
            return;
          }

          if (isInteractionTargetEligible(currentPlayer, currentTarget)) {
            state.preferredTargetId = target.id;
            state.pointer.setButton('INTERACT', true);
            return;
          }

          const approach = getInteractionApproachPosition(currentTarget);
          const destination = approach ?? getInteractionTargetPosition(currentTarget);
          const arrivalDistance = approach
            ? 22
            : Math.max(42, currentTarget.interactionRadius * 0.72);
          getClickToMoveManager(this.game).navigateToInteraction(
            state.scene,
            currentTarget.id,
            destination,
            arrivalDistance,
            () => {
              if (isDialogueBlocking(state.scene)) {
                return;
              }
              const arrivedPlayer = findPlayer(state.scene);
              const arrivedTarget = getSceneInteractionRegistry(state.scene)
                .getTargetSnapshot()
                .find((candidate) => candidate.id === target.id);
              if (
                arrivedPlayer &&
                arrivedTarget &&
                isInteractionTargetEligible(arrivedPlayer, arrivedTarget)
              ) {
                this.activate(state.scene, arrivedTarget);
              }
            },
          );
        });
        const release = () => state.pointer.setButton('INTERACT', false);
        zone.on('pointerup', release);
        zone.on('pointerout', release);
        zone.on('pointerupoutside', release);
        state.directZones.set(target.id, zone);
      }
      // An overlapping person or explicit action wins over a painted threshold.
      zone
        .setPosition(zoneX, zoneY)
        .setDepth(target.activationMode === 'walk-through' ? 107 : 108)
        .setVisible(true);
    }

    for (const [targetId, zone] of state.directZones) {
      if (!wanted.has(targetId)) {
        zone.destroy();
        state.directZones.delete(targetId);
      }
    }
  }

  private activate(scene: Phaser.Scene, target: InteractionTarget): unknown {
    gameEventBus.emit('INTERACTION_ACTIVATED', {
      interactionId: target.id,
      actionKind: target.actionKind ?? 'interact',
      resultType: target.result.type,
    });

    switch (target.result.type) {
      case 'callback':
        return target.result.activate();
      case 'scene-transition':
        scene.scene.start(target.result.sceneKey, target.result.payload);
        return;
      case 'message': {
        getWorldFeedbackPresenter(scene).showReaction(
          `${target.result.title}\n${target.result.message}`,
          getInteractionTargetPosition(target),
          3500,
        );
        return;
      }
      case 'dialogue':
        getWorldConversationPresenter().start(scene, target.result.dialogueId, {
          onComplete: target.result.onComplete,
          onClose: target.result.onClose,
        });
        return;
    }
  }

  private destroyState(state: SceneCoordinatorState): void {
    for (const zone of state.directZones.values()) {
      zone.destroy();
    }
    state.directZones.clear();
    state.affordances.destroy();
    state.prompt.destroy();
    state.input.destroy();
  }
}

let browserWorldInteractionCoordinator: WorldInteractionCoordinator | null = null;

export function getWorldInteractionCoordinator(game: Phaser.Game): WorldInteractionCoordinator {
  browserWorldInteractionCoordinator ??= new WorldInteractionCoordinator(game);
  return browserWorldInteractionCoordinator;
}
