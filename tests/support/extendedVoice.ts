import { expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
type RepairLedger = typeof import('../../docs/work-packages/SOUND-VOICE-SAGE-SERVICE-ASSETS.json');
const repair: RepairLedger = JSON.parse(
  readFileSync(
    new URL('../../docs/work-packages/SOUND-VOICE-SAGE-SERVICE-ASSETS.json', import.meta.url),
    'utf8',
  ),
);

type Kind = 'short' | 'choice' | 'choice-follow-up' | 'legacy-npc-feedback';

export async function traceExtendedVoice(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const clips: HTMLAudioElement[] = [];
    const native = window.Audio;
    window.Audio = new Proxy(native, {
      construct(target, args) {
        const clip = Reflect.construct(target, args) as HTMLAudioElement;
        clips.push(clip);
        return clip;
      },
    });
    (window as typeof window & { __extendedVoiceClips?: HTMLAudioElement[] }).__extendedVoiceClips =
      clips;
  });
}

export function extendedVoicePath(
  speakerId: string,
  text: string,
  kind: Kind = 'short',
): string | null {
  const planned = repair.planned.find((item) =>
    item.bindings.some(
      (binding) =>
        binding.speakerId === speakerId && binding.kind === kind && binding.text === text,
    ),
  );
  if (!planned)
    throw new Error('Expected a frozen coach or service caption: ' + speakerId + ' ' + text);
  const asset = repair.shipped.find((item) => item.name === planned.name);
  if (!asset) expect(repair.deferred_actors).toContain(planned.speaker);
  return asset ? asset.path.slice('public'.length) : null;
}

export async function expectExtendedVoice(
  page: Page,
  speakerId: string,
  text: string,
  kind: Kind = 'short',
): Promise<string | null> {
  const path = extendedVoicePath(speakerId, text, kind);
  if (!path) {
    // An unavailable locked actor intentionally keeps text only. Never let
    // an old caption play as though it were the new one.
    const actor = speakerId.split(':')[1];
    await page.waitForTimeout(350);
    expect(
      await page.evaluate((slug) => {
        const clips =
          (window as typeof window & { __extendedVoiceClips?: HTMLAudioElement[] })
            .__extendedVoiceClips ?? [];
        return clips.some(
          (clip) => clip.src.includes('/audio/voice/' + slug + '/') && !clip.paused,
        );
      }, actor),
    ).toBe(false);
    return null;
  }
  await page.waitForFunction((expected) => {
    const clips =
      (window as typeof window & { __extendedVoiceClips?: HTMLAudioElement[] })
        .__extendedVoiceClips ?? [];
    return clips.some(
      (clip) => clip.src.endsWith(expected) && !clip.paused && clip.currentTime > 0,
    );
  }, path);
  return path;
}

export async function expectExtendedVoiceStopped(page: Page, path: string | null): Promise<void> {
  if (!path) return;
  await expect
    .poll(() =>
      page.evaluate((expected) => {
        const clips = (
          (window as typeof window & { __extendedVoiceClips?: HTMLAudioElement[] })
            .__extendedVoiceClips ?? []
        ).filter((clip) => clip.src.endsWith(expected));
        return clips.length > 0 && clips.every((clip) => clip.paused);
      }, path),
    )
    .toBe(true);
}

export async function extendedVoiceCount(page: Page, path: string | null): Promise<number> {
  if (!path) return 0;
  return page.evaluate(
    (expected) =>
      (
        (window as typeof window & { __extendedVoiceClips?: HTMLAudioElement[] })
          .__extendedVoiceClips ?? []
      ).filter((clip) => clip.src.endsWith(expected)).length,
    path,
  );
}
