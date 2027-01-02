import type { GameEventMap, TypedEventBus } from '../events/GameEventBus';
import type { VerticalSliceSfx } from './VerticalSliceAudio';

export type SfxOrigin = 'direct' | 'event';
export type RewardSfx = 'collect' | 'discovery' | 'quest-complete';

// Dedicated world interactions already play their own sound before the story
// callback. Suppress only the synchronous reward sounds from that callback;
// the quest engine, reward visuals, inventory and save still receive all events.
let noteRewardDepth = 0;
export function withDedicatedInteractionAudio<T>(action: () => T): T {
  noteRewardDepth += 1;
  try {
    return action();
  } finally {
    noteRewardDepth -= 1;
  }
}

export const withCrystalNoteRewardAudio = withDedicatedInteractionAudio;

/** Only the global audio owner subscribes here. Presentation-only subscribers
 * never replay these sounds, including when a visual is suppressed. */
export function bindRewardSfxEvents(
  bus: TypedEventBus<GameEventMap>,
  play: (cue: RewardSfx) => void,
): () => void {
  const playReward = (cue: RewardSfx) => {
    if (noteRewardDepth === 0) play(cue);
  };
  const unsubscribers = [
    bus.on('ITEM_COLLECTED', () => playReward('collect')),
    bus.on('SHIMMER_REWARDED', () => playReward('collect')),
    bus.on('DISCOVERY_UNLOCKED', () => playReward('discovery')),
    bus.on('QUEST_COMPLETED', () => playReward('quest-complete')),
  ];
  return () => {
    for (const unsubscribe of unsubscribers) unsubscribe();
  };
}

const COALESCED_CUES = ['collect', 'discovery', 'quest-complete', 'dialogue'] as const;
export type CoalescedCue = (typeof COALESCED_CUES)[number];

function isCoalescedCue(cue: VerticalSliceSfx): cue is CoalescedCue {
  return COALESCED_CUES.some((candidate) => candidate === cue);
}

/**
 * Semantic events have one audio subscriber; older manual scene callers may
 * still request that same reward. Pair only opposite-origin requests for the
 * same cue within a small window. Different cues, two successive independent
 * events/direct actions and race timing cues are never throttled by this.
 */
export class SemanticSfxCoalescer {
  private readonly recent = new Map<CoalescedCue, { origin: SfxOrigin; time: number }>();

  public accept(cue: VerticalSliceSfx, origin: SfxOrigin, now = performance.now()): boolean {
    if (!isCoalescedCue(cue)) return true;
    const previous = this.recent.get(cue);
    if (
      previous &&
      previous.origin !== origin &&
      now >= previous.time &&
      now - previous.time < 120
    ) {
      // Consume the matching pair; the next independent event is not shadowed.
      this.recent.delete(cue);
      return false;
    }
    this.recent.set(cue, { origin, time: now });
    return true;
  }

  public clear(cue?: CoalescedCue): void {
    if (cue) this.recent.delete(cue);
    else this.recent.clear();
  }
}
