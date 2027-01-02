import type Phaser from 'phaser';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';

/** Exact authored scripts for a future approved announcer recording. Names are
 * presented in UI only; an arbitrary player name is never sent to speech. */
export const PODIUM_ANNOUNCER_ID = 'resident:race-announcer';
export const PODIUM_LINES = {
  win: 'And the winner is... you! What a spectacular finish!',
  second: 'A huge cheer for our winner! And you take second place. Brilliant racing!',
  third: 'A huge cheer for our winner! And you take third place. Wonderful racing!',
  finish: 'A huge cheer for our winner! Well raced, everyone!',
  cup: 'And the Cup winner is... you! What a magnificent championship!',
  cupTie: 'We have joint Cup champions! A huge cheer for our winners!',
  grandFinal: 'And the Grand Final winner is... you! Champion of the Valley!',
  practiceWin: 'And the winner is... you! What a spectacular practice finish!',
} as const;

export interface PodiumAnnouncement {
  /** Exact subtitle and later voice binding. */
  speech: (typeof PODIUM_LINES)[keyof typeof PODIUM_LINES];
  /** Accurate live winning name(s) and placement, never part of voice ID. */
  result: string;
}

type CompetitiveStanding = {
  name: string;
  place: number;
  isPlayer: boolean;
  finished: boolean;
};

function placeLabel(place: number): string {
  const suffix =
    place % 100 >= 11 && place % 100 <= 13
      ? 'th'
      : (({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[place % 10] ?? 'th');
  return String(place) + suffix;
}

export function competitivePodiumAnnouncement(
  standings: readonly CompetitiveStanding[],
  mode: 'race' | 'grand-final' | 'practice' = 'race',
): PodiumAnnouncement | null {
  const player = standings.find((row) => row.isPlayer);
  const winner = standings.find((row) => row.place === 1);
  if (!player?.finished || !winner?.finished || !Number.isInteger(player.place) || player.place < 1)
    return null;
  const speech = winner.isPlayer
    ? mode === 'grand-final'
      ? PODIUM_LINES.grandFinal
      : mode === 'practice'
        ? PODIUM_LINES.practiceWin
        : PODIUM_LINES.win
    : player.place === 2
      ? PODIUM_LINES.second
      : player.place === 3
        ? PODIUM_LINES.third
        : PODIUM_LINES.finish;
  return {
    speech,
    result: `Winner: ${winner.isPlayer ? 'You' : winner.name} · Your place: ${placeLabel(player.place)}`,
  };
}

export function cupPodiumAnnouncement(
  standings: readonly { name: string; rank: number }[],
  complete: boolean,
): PodiumAnnouncement | null {
  const player = standings.find((row) => row.name === 'You');
  const winners = standings.filter((row) => row.rank === 1);
  if (!complete || !player || player.rank !== 1 || !winners.length) return null;
  return {
    speech: winners.length > 1 ? PODIUM_LINES.cupTie : PODIUM_LINES.cup,
    result: `${winners.length > 1 ? 'Cup winners' : 'Cup winner'}: ${winners.map((r) => r.name).join(', ')}`,
  };
}

type SpeechPort = {
  playVoice(path: string, owner: object): boolean;
  stopVoice(owner: object): void;
};

/** One delivery attempt belongs to one actual result, not to redraws, polling,
 * a later standings visit or another panel following the same ceremony. */
export class PodiumSpeechDelivery {
  private readonly owner = {};
  private started = false;
  private cancelled = false;
  constructor(
    private readonly resolve: (caption: string) => Promise<string | null>,
    private readonly audio: SpeechPort,
    private readonly isActive: () => boolean,
  ) {}
  public async start(announcement: PodiumAnnouncement): Promise<void> {
    if (this.started || this.cancelled) return;
    this.started = true;
    try {
      const path = await this.resolve(announcement.speech);
      if (path && !this.cancelled && this.isActive()) this.audio.playVoice(path, this.owner);
    } catch {
      // Missing/unavailable media never interrupts the completed result.
    }
  }
  public cancel(): void {
    if (this.cancelled) return;
    this.cancelled = true;
    this.audio.stopVoice(this.owner);
  }
}

/** Scope to a real result container; speech obeys existing local voice settings.
 * No speech assets are added before the announcer identity has been approved. */
export function mountPodiumAnnouncement(
  scene: Phaser.Scene,
  root: Phaser.GameObjects.Container,
  announcement: PodiumAnnouncement | null,
): void {
  if (!announcement) return;
  const delivery = new PodiumSpeechDelivery(
    async (caption) => {
      const { resolveLegacyNpcVoiceBinding } = await import('../../content/voiceBindings');
      return resolveLegacyNpcVoiceBinding(PODIUM_ANNOUNCER_ID, caption);
    },
    getVerticalSliceAudio(),
    () => root.active && scene.scene.isActive(),
  );
  const cancel = (): void => {
    delivery.cancel();
    scene.events.off('shutdown', cancel);
  };
  scene.events.once('shutdown', cancel);
  root.once('destroy', cancel);
  void delivery.start(announcement);
}
