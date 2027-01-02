import { expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
type RepairLedger = typeof import('../../docs/work-packages/SOUND-VOICE-NEW-CAST-ASSETS.json');
const repair: RepairLedger = JSON.parse(
  readFileSync(
    new URL('../../docs/work-packages/SOUND-VOICE-NEW-CAST-ASSETS.json', import.meta.url),
    'utf8',
  ),
);

type Kind = 'short' | 'choice' | 'choice-follow-up' | 'legacy-npc-feedback';

export async function traceNewCastVoice(page: Page): Promise<void> {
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
    (window as typeof window & { __newCastClips?: HTMLAudioElement[] }).__newCastClips = clips;
  });
}

export function newCastVoicePath(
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
  if (!planned) throw new Error('Expected a frozen new cast caption: ' + speakerId + ' ' + text);
  const asset = repair.shipped.find((item) => item.name === planned.name);
  if (!asset) expect(repair.deferred_actors).toContain(planned.speaker);
  return asset ? asset.path.slice('public'.length) : null;
}

export async function expectNewCastVoice(
  page: Page,
  speakerId: string,
  text: string,
  kind: Kind = 'short',
): Promise<string | null> {
  const path = newCastVoicePath(speakerId, text, kind);
  if (!path) {
    // An unavailable locked actor intentionally keeps text only. Never let
    // an old caption play as though it were the new one.
    const actor = speakerId.split(':')[1];
    await page.waitForTimeout(350);
    expect(
      await page.evaluate((slug) => {
        const clips =
          (window as typeof window & { __newCastClips?: HTMLAudioElement[] }).__newCastClips ?? [];
        return clips.some(
          (clip) => clip.src.includes('/audio/voice/' + slug + '/') && !clip.paused,
        );
      }, actor),
    ).toBe(false);
    return null;
  }
  await page.waitForFunction((expected) => {
    const clips =
      (window as typeof window & { __newCastClips?: HTMLAudioElement[] }).__newCastClips ?? [];
    return clips.some(
      (clip) => clip.src.endsWith(expected) && !clip.paused && clip.currentTime > 0,
    );
  }, path);
  return path;
}

export async function expectNewCastVoiceStopped(page: Page, path: string | null): Promise<void> {
  if (!path) return;
  await expect
    .poll(() =>
      page.evaluate((expected) => {
        const clips = (
          (window as typeof window & { __newCastClips?: HTMLAudioElement[] }).__newCastClips ?? []
        ).filter((clip) => clip.src.endsWith(expected));
        return clips.length > 0 && clips.every((clip) => clip.paused);
      }, path),
    )
    .toBe(true);
}
