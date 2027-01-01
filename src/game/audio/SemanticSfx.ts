import type { GameEventMap, TypedEventBus } from '../events/GameEventBus';
import type { VerticalSliceSfx } from './VerticalSliceAudio';

export type SfxOrigin = 'direct' | 'event';
export type RewardSfx = 'collect' | 'discovery' | 'quest-complete';

/** Only the global audio owner subscribes here. Presentation-only subscribers
 * never replay these sounds, including when a visual is suppressed. */
export function bindRewardSfxEvents(
  bus: TypedEventBus<GameEventMap>,
  play: (cue: RewardSfx) => void,
): () => void {
  const unsubscribers = [
    bus.on('ITEM_COLLECTED', () => play('collect')),
    bus.on('SHIMMER_REWARDED', () => play('collect')),
    bus.on('DISCOVERY_UNLOCKED', () => play('discovery')),
    bus.on('QUEST_COMPLETED', () => play('quest-complete')),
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
