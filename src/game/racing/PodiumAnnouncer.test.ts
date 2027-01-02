import { describe, expect, it, vi } from 'vitest';
import { resolveLegacyNpcVoiceBinding } from '../../content/voiceBindings';
import winnerRevision from '../../../docs/work-packages/SOUND-VOICE-WINNER-NOVA-REVISION.json';
import newCast from '../../../docs/work-packages/SOUND-VOICE-NEW-CAST-ASSETS.json';
import {
  competitivePodiumAnnouncement,
  cupPodiumAnnouncement,
  PODIUM_ANNOUNCER_ID,
  PODIUM_LINES,
  PodiumSpeechDelivery,
} from './PodiumAnnouncer';

const player = { name: 'An arbitrary player name', place: 1, isPlayer: true, finished: true };
const nova = { name: 'Nova', place: 2, isPlayer: false, finished: true };

describe('podium announcer authored outcomes', () => {
  it('celebrates an actual player win without speaking an arbitrary name', () => {
    expect(competitivePodiumAnnouncement([player, nova])).toEqual({
      speech: PODIUM_LINES.win,
      result: 'Winner: You · Your place: 1st',
    });
  });
  it('non-winning finishes have no announcer speech or caption', () => {
    for (const place of [2, 3, 4, 8]) {
      expect(
        competitivePodiumAnnouncement([
          { ...nova, place: 1 },
          { ...player, place },
        ]),
      ).toBeNull();
    }
  });
  it('does not guess a winner when the player or winner has not finished', () => {
    expect(competitivePodiumAnnouncement([{ ...player, finished: false }, nova])).toBeNull();
    expect(
      competitivePodiumAnnouncement([
        { ...nova, place: 1, finished: false },
        { ...player, place: 2 },
      ]),
    ).toBeNull();
    expect(competitivePodiumAnnouncement([nova])).toBeNull();
  });
  it('uses the same brief winning call on regular, Grand Final and practice victories', () => {
    for (const mode of ['race', 'grand-final', 'practice'] as const) {
      expect(competitivePodiumAnnouncement([player, nova], mode)?.speech).toBe('WINNER!');
      expect(
        competitivePodiumAnnouncement(
          [
            { ...nova, place: 1 },
            { ...player, place: 2 },
          ],
          mode,
        ),
      ).toBeNull();
    }
  });
  it('celebrates only completed Cup victories and announces ties as joint winners', () => {
    const sole = [
      { name: 'You', rank: 1 },
      { name: 'Nova', rank: 2 },
    ];
    expect(cupPodiumAnnouncement(sole, true)).toEqual({
      speech: PODIUM_LINES.win,
      result: 'Cup winner: You',
    });
    expect(cupPodiumAnnouncement(sole, false)).toBeNull();
    expect(
      cupPodiumAnnouncement(
        [
          { name: 'You', rank: 2 },
          { name: 'Nova', rank: 1 },
        ],
        true,
      ),
    ).toBeNull();
    expect(
      cupPodiumAnnouncement(
        [
          { name: 'You', rank: 1 },
          { name: 'Nova', rank: 1 },
        ],
        true,
      ),
    ).toEqual({ speech: PODIUM_LINES.win, result: 'Cup winners: You, Nova' });
  });
  it('uses only the selected exact new WINNER stinger; old recordings are preserved for rollback', () => {
    const selected = winnerRevision.shipped.find((item) => item.speaker === 'race-announcer');
    expect(resolveLegacyNpcVoiceBinding(PODIUM_ANNOUNCER_ID, PODIUM_LINES.win)).toBe(
      selected ? selected.path.slice('public'.length) : null,
    );
    expect(resolveLegacyNpcVoiceBinding(PODIUM_ANNOUNCER_ID, 'WINNER!!')).toBeNull();
    for (const line of newCast.shipped.filter((item) => item.speaker === 'race-announcer')) {
      expect(resolveLegacyNpcVoiceBinding(PODIUM_ANNOUNCER_ID, line.spoken)).toBe(
        line.path.slice('public'.length),
      );
    }
  });
});

describe('owned result speech lifecycle', () => {
  const announcement = { speech: PODIUM_LINES.win, result: 'Winner: You · Your place: 1st' };
  it('resolves and attempts delivery only once, including repeated redraw requests; stops only its owner', async () => {
    const audio = { playVoice: vi.fn((_path: string, _owner: object) => true), stopVoice: vi.fn() };
    const resolve = vi.fn(async () => '/audio/voice/race-announcer/win.mp3');
    const delivery = new PodiumSpeechDelivery(resolve, audio, () => true);
    await Promise.all([delivery.start(announcement), delivery.start(announcement)]);
    expect(resolve).toHaveBeenCalledTimes(1);
    expect(audio.playVoice).toHaveBeenCalledTimes(1);
    const owner = audio.playVoice.mock.calls[0]?.[1];
    delivery.cancel();
    delivery.cancel();
    expect(audio.stopVoice).toHaveBeenCalledTimes(1);
    expect(audio.stopVoice).toHaveBeenCalledWith(owner);
    await delivery.start(announcement);
    expect(audio.playVoice).toHaveBeenCalledTimes(1);
  });
  it('never plays a delayed lookup after dismissal, scene removal, or missing media', async () => {
    let complete!: (path: string | null) => void;
    const audio = { playVoice: vi.fn(() => false), stopVoice: vi.fn() };
    const pending = new PodiumSpeechDelivery(
      () =>
        new Promise((resolve) => {
          complete = resolve;
        }),
      audio,
      () => true,
    );
    const task = pending.start(announcement);
    pending.cancel();
    complete('/audio/voice/race-announcer/win.mp3');
    await task;
    const inactive = new PodiumSpeechDelivery(
      async () => '/audio/voice/race-announcer/win.mp3',
      audio,
      () => false,
    );
    await inactive.start(announcement);
    const noMedia = new PodiumSpeechDelivery(
      async () => null,
      audio,
      () => true,
    );
    await noMedia.start(announcement);
    expect(audio.playVoice).not.toHaveBeenCalled();
  });
  it('delegates voice settings to the shared audio service, does not retry a muted/blocked attempt', async () => {
    const audio = { playVoice: vi.fn(() => false), stopVoice: vi.fn() };
    const delivery = new PodiumSpeechDelivery(
      async () => '/audio/voice/race-announcer/win.mp3',
      audio,
      () => true,
    );
    await delivery.start(announcement);
    await delivery.start(announcement);
    expect(audio.playVoice).toHaveBeenCalledTimes(1);
  });
});
