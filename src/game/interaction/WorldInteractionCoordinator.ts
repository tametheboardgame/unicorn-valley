import Phaser from 'phaser';
import { getWorldConversationPresenter } from '../dialogue/WorldConversationPresenter';
import { gameEventBus } from '../events/GameEventBus';
import { getClickToMoveManager } from '../input/ClickToMoveManager';
import { InputController } from '../input/InputController';
import {
  getExplorationMovementReleaseEpoch,
  hasHeldExplorationMovementInput,
} from '../input/KeyboardInputAdapter';
import { PointerTouchInputAdapter } from '../input/PointerTouchInputAdapter';
import { getWalkableWorldPlayer } from '../player/PlayerEntity';
import { InteractionPrompt } from '../ui/InteractionPrompt';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import { WORLD_PLAYER_NAME } from '../world/WorldTraversalPolishManager';
import { isDoorAtContact, reachesDoorContact, resolveDoorContact } from './DoorContact';
import { matchesDoorDirection } from './DoorMovementIntent';
import {
  isInteractionActivationSuppressed,
  isInteractionModalActive,
} from './InteractionModalState';
import type { InteractionTarget } from './InteractionTarget';
import {
  getInteractionApproachPosition,
  getInteractionTargetPosition,
  isInteractionTargetAvailable,
  isInteractionTargetEligible,
  selectAutomaticInteractionTarget,
  selectInteractionTarget,
} from './InteractionTargeting';
import { getSceneInteractionRegistry } from './SceneInteractionRegistry';
import { isWorldDoorTransitionActive, runWorldDoorTransition } from './WorldDoorTransition';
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
  previousPlayerPosition: Point | null;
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
  private arrivalReleaseEpoch: number | null = null;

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

  private guardArrival(): void {
    this.arrivalReleaseEpoch = hasHeldExplorationMovementInput()
      ? getExplorationMovementReleaseEpoch()
      : null;
  }

  private update(): void {
    // A physical key inherited from a previous scene must be released.
    // Actual directional movement intent (not residual speed) owns contact,
    // so a fresh inward press works immediately without a quiet-frame delay.
    if (this.arrivalReleaseEpoch !== getExplorationMovementReleaseEpoch()) {
      this.arrivalReleaseEpoch = null;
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

    // A legacy physical region gateway can also arrive with a held key.
    if (
      hasHeldExplorationMovementInput() &&
      targets.some(
        ({ activationMode }) => activationMode === 'walk-through' || activationMode === 'automatic',
      )
    ) {
      this.guardArrival();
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
      previousPlayerPosition: null,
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
    const world = getWalkableWorldPlayer(state.scene);
    const movement = world?.sprite.getData('world-movement-intent');
    const blocked = (world?.sprite.body as Phaser.Physics.Arcade.Body | undefined)?.blocked;
    const navigationTarget = getClickToMoveManager(this.game).getInteractionNavigationTargetId(
      state.scene,
    );
    const dialogueBlocking = isDialogueBlocking(state.scene);
    const previous = state.previousPlayerPosition;
    state.previousPlayerPosition = player;
    // A held key during a modal must be released, but a fresh inward press
    // while standing against an open door needs no retreat/occupancy edge.
    if (dialogueBlocking && hasHeldExplorationMovementInput()) {
      this.guardArrival();
    }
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

    if (this.arrivalReleaseEpoch === null && (movement?.x || movement?.y)) {
      // Door contacts are disjoint painted openings. Avoid allocating and
      // sorting a new candidate array every moving frame; find the nearest
      // eligible contact only if a real directional push reaches it.
      let crossing: InteractionTarget | undefined;
      let nearest = Infinity;
      for (const target of getSceneInteractionRegistry(state.scene).getTargetSnapshot()) {
        if (
          target.activationMode !== 'walk-through' ||
          (navigationTarget && navigationTarget !== target.id) ||
          !isInteractionTargetAvailable(target) ||
          (typeof target.reachable === 'function'
            ? !target.reachable(player)
            : target.reachable === false)
        )
          continue;
        const contact = resolveDoorContact(target, getInteractionTargetPosition(target));
        if (!reachesDoorContact(contact, player, previous, movement, blocked)) continue;
        const distance = Math.hypot(player.x - contact.position.x, player.y - contact.position.y);
        if (distance < nearest) {
          crossing = target;
          nearest = distance;
        }
      }
      if (crossing) {
        this.guardArrival();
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
      this.arrivalReleaseEpoch === null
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
            // A direct painted-door tap walks to the safe approach, then
            // pushes into the same physical contact line as keyboard input.
            const contact = resolveDoorContact(
              currentTarget,
              getInteractionTargetPosition(currentTarget),
            );
            const navigationAccepted = getClickToMoveManager(this.game).navigateToInteraction(
              state.scene,
              currentTarget.id,
              getInteractionTargetPosition(currentTarget),
              8,
              () => undefined,
              {
                direction: contact.direction,
                radius: currentTarget.interactionRadius,
                atContact: isDoorAtContact(contact, currentPlayer),
              },
            );
            // A fresh accepted tap after release supersedes inherited motion.
            if (navigationAccepted && !hasHeldExplorationMovementInput()) {
              this.arrivalReleaseEpoch = null;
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
