import { expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

type Ledger = typeof import('../../docs/work-packages/SOUND-VOICE-WINNER-NOVA-REVISION.json');
const ledger: Ledger = JSON.parse(
  readFileSync(
    new URL('../../docs/work-packages/SOUND-VOICE-WINNER-NOVA-REVISION.json', import.meta.url),
    'utf8',
  ),
);

export async function traceWinnerVoice(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const clips: { audio: HTMLAudioElement; plays: number }[] = [];
    const Native = window.Audio;
    window.Audio = new Proxy(Native, {
      construct(target, args) {
        const audio = Reflect.construct(target, args) as HTMLAudioElement;
        const clip = { audio, plays: 0 };
        clips.push(clip);
        audio.addEventListener('playing', () => {
          clip.plays += 1;
        });
        return audio;
      },
    });
    (window as typeof window & { __winnerClips?: typeof clips }).__winnerClips = clips;
  });
}

export async function winnerVoiceCount(page: Page): Promise<number> {
  return page.evaluate(() => {
    const clips =
      (window as typeof window & { __winnerClips?: { audio: HTMLAudioElement; plays: number }[] })
        .__winnerClips ?? [];
    return clips
      .filter(({ audio }) => audio.src.includes('/audio/voice/race-announcer/'))
      .reduce((sum, c) => sum + c.plays, 0);
  });
}

export async function expectWinnerVoice(page: Page, previous = 0): Promise<string | null> {
  const selected = ledger.shipped.find((item) => item.speaker === 'race-announcer');
  if (!selected) {
    await page.waitForTimeout(500);
    expect(await winnerVoiceCount(page)).toBe(previous);
    return null;
  }
  const path = selected.path.slice('public'.length);
  // Use actual native playing events, not whether the very short sting is still
  // running at the next diagnostic frame.
  await expect.poll(() => winnerVoiceCount(page)).toBe(previous + 1);
  expect(
    await page.evaluate((expected) => {
      const clips =
        (window as typeof window & { __winnerClips?: { audio: HTMLAudioElement; plays: number }[] })
          .__winnerClips ?? [];
      return clips
        .filter((c) => c.audio.src.includes('/audio/voice/race-announcer/') && c.plays > 0)
        .every((c) => c.audio.src.endsWith(expected));
    }, path),
  ).toBe(true);
  return path;
}

export async function expectNoWinnerVoice(page: Page, previous = 0): Promise<void> {
  await page.waitForTimeout(450);
  expect(await winnerVoiceCount(page)).toBe(previous);
}

export async function expectWinnerVoiceStopped(page: Page, path: string | null): Promise<void> {
  if (!path) return;
  await expect
    .poll(() =>
      page.evaluate((expected) => {
        const clips =
          (
            window as typeof window & {
              __winnerClips?: { audio: HTMLAudioElement; plays: number }[];
            }
          ).__winnerClips ?? [];
        return clips.filter((c) => c.audio.src.endsWith(expected)).every((c) => c.audio.paused);
      }, path),
    )
    .toBe(true);
}
