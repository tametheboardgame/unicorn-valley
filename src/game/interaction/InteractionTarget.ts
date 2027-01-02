import type { DialogueId } from '../../content/contentTypes';
import type { MapPoint } from '../world/MapTraversal';

export type InteractionActionKind =
  | 'talk'
  | 'enter'
  | 'start'
  | 'inspect'
  | 'buy'
  | 'use'
  | 'pick-up'
  | 'decorate'
  | 'interact';

export type DoorDirection = 'up' | 'down' | 'left' | 'right';
export type InteractionActivationMode = 'explicit' | 'automatic' | 'walk-through';
export type InteractionPosition = MapPoint | (() => MapPoint);
export type InteractionCondition = boolean | (() => boolean);

export interface InteractionDirectArea {
  width: number;
  height: number;
  offsetX?: number;
  offsetY?: number;
  name?: string;
}

export type InteractionResult =
  | {
      type: 'message';
      title: string;
      message: string;
    }
  | {
      type: 'scene-transition';
      sceneKey: string;
      payload?: Record<string, unknown>;
    }
  | {
      type: 'dialogue';
      dialogueId: DialogueId;
      onComplete?: () => void;
      onClose?: () => void;
    }
  | {
      type: 'callback';
      activate: () => void;
    };

/**
 * One semantic contract for anything the player can explicitly engage with in the world.
 *
 * Position, visibility and enabled state may be live functions so moving residents and changing
 * quest objects do not need duplicate hit zones or stale target copies. Presentation consumes
 * actionKind directly and never infers behaviour from rendered text. directArea is optional
 * presentation geometry for targets that need a larger touch affordance; activation still routes
 * through the shared coordinator and the target remains range-gated by interactionRadius.
 * worldAffordance is an explicit opt-in for subtle, silent interactions whose action is not obvious
 * from the world art alone. Doors, NPCs, gateways and obvious landmarks should normally leave it
 * undefined and rely on the physical object plus the contextual action prompt when in range.
 */
export interface InteractionTarget {
  id: string;
  label: string;
  actionLabel: string;
  actionKind?: InteractionActionKind;
  /** Talk targets have physical personal space unless they explicitly allow pass-through. */
  blocksMovement?: boolean;
  /** Walk-through doors are armed only after a real outside-to-inside crossing. The
   * invisible directArea is a click-to-walk surface, never an activation button. */
  activationMode?: InteractionActivationMode;
  /** Normal direction of deliberate movement into the physical threshold. */
  doorDirection?: DoorDirection;
  /** Optional exact painted opening when touch anchor and physical face differ. */
  doorContact?: { position: MapPoint; halfWidth: number };
  worldAffordance?: boolean;
  position: InteractionPosition;
  interactionRadius: number;
  priority?: number;
  visible?: InteractionCondition;
  enabled?: InteractionCondition;
  reachable?: InteractionCondition | ((playerPosition: MapPoint) => boolean);
  approachPosition?: InteractionPosition;
  directArea?: InteractionDirectArea;
  result: InteractionResult;
}
