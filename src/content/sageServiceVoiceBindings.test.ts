import { SUNBEAM_CHESS_LESSONS } from '../game/activities/SunbeamChessLessons';
import { SUNBEAM_CHESS_PUZZLES } from '../game/activities/SunbeamChessPuzzles';
import { describe, expect, it } from 'vitest';
import type { CharacterId, DialogueNode } from './contentTypes';
import { resolveLegacyNpcVoiceBinding, resolveVoiceBinding } from './voiceBindings';
import { VOICE_CATALOGUE } from '../generated/voiceCatalogue';
import repair from '../../docs/work-packages/SOUND-VOICE-SAGE-SERVICE-ASSETS.json';

describe('fixed Sage coach and service voice ledger', () => {
  it('contains exactly the 69 unique static coach event captions, excluding all objective labels and dynamic feedback', () => {
    const challenges = [...SUNBEAM_CHESS_LESSONS, ...SUNBEAM_CHESS_PUZZLES];
    const instances = challenges.flatMap((item) => [
      item.intro,
      item.success,
      item.hints.notice,
      item.hints.question,
      item.hints.nudge,
      item.hints.show,
    ]);
    expect(instances).toHaveLength(72);
    const exact = [...new Set<string>(instances)].sort();
    expect(exact).toHaveLength(69);
    const plan = repair.planned
      .filter((line) => line.speaker === 'sage')
      .map((line) => line.spoken)
      .sort();
    expect(plan).toEqual(exact);
    for (const item of challenges) expect(plan).not.toContain(item.objective);
    expect(plan.filter((text) => text === 'Move the rook from A1 to A8.')).toHaveLength(1);
    expect(plan.filter((text) => text === 'Move the queen from G6 to G7.')).toHaveLength(1);
  });
  it('qualifies every exact key, shared alias, local catalogue path and deferred fallback', () => {
    const seen = new Set<string>();
    const assetNames = new Set<string>();
    for (const line of repair.planned) {
      const asset = repair.shipped.find((item) => item.name === line.name);
      const path = asset ? asset.path.slice('public'.length) : null;
      if (asset) {
        expect(assetNames.has(asset.name)).toBe(false);
        assetNames.add(asset.name);
        expect(VOICE_CATALOGUE.some((entry) => entry.path === path)).toBe(true);
      } else {
        expect(repair.deferred_actors).toContain(line.speaker);
      }
      for (const binding of line.bindings) {
        const key = JSON.stringify([binding.speakerId, binding.kind, binding.text]);
        expect(seen.has(key)).toBe(false);
        seen.add(key);
        if (binding.kind === 'legacy-npc-feedback') {
          expect(resolveLegacyNpcVoiceBinding(binding.speakerId, binding.text)).toBe(path);
          expect(resolveLegacyNpcVoiceBinding(binding.speakerId, binding.text + '!')).toBeNull();
          expect(
            resolveLegacyNpcVoiceBinding('character:unbound-example', binding.text),
          ).toBeNull();
          continue;
        }
        const speakerId = binding.speakerId as CharacterId;
        const choice = binding.kind === 'choice';
        const short = binding.kind === 'short';
        const node: DialogueNode = choice
          ? {
              id: 'world-conversation:short-choice' as DialogueNode['id'],
              type: 'choice',
              speakerId,
              prompt: binding.text,
              choices: [],
            }
          : {
              id: (short
                ? 'world-conversation:short-line'
                : 'world-conversation:short-choice:follow-up:1') as DialogueNode['id'],
              type: 'line',
              speakerId,
              text: binding.text,
            };
        const dialogue = short
          ? 'dialogue:world-conversation-short'
          : 'dialogue:world-conversation-choice';
        expect(resolveVoiceBinding(dialogue, node), key).toBe(path);
        expect(
          resolveVoiceBinding(dialogue, {
            ...node,
            speakerId: 'character:unbound-example' as CharacterId,
          }),
        ).toBeNull();
        const altered =
          node.type === 'choice'
            ? { ...node, prompt: node.prompt + '!' }
            : { ...node, text: node.text + '!' };
        expect(resolveVoiceBinding(dialogue, altered)).toBeNull();
        expect(resolveVoiceBinding(dialogue, node, {}, [])).toBeNull();
      }
    }
    expect(repair.planned).toHaveLength(71);
    expect(seen.size).toBe(71);
    expect(assetNames.size).toBe(repair.shipped.length);
  });
});
