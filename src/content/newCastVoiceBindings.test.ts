import { describe, expect, it } from 'vitest';
import type { CharacterId, DialogueNode } from './contentTypes';
import { resolveLegacyNpcVoiceBinding, resolveVoiceBinding } from './voiceBindings';
import { VOICE_CATALOGUE } from '../generated/voiceCatalogue';
import repair from '../../docs/work-packages/SOUND-VOICE-NEW-CAST-ASSETS.json';

describe('new fictional character audition exact voice ledger', () => {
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
    expect(repair.planned).toHaveLength(12);
    expect(seen.size).toBe(12);
    expect(assetNames.size).toBe(repair.shipped.length);
    const cardamom = repair.shipped.find(
      (line) => line.speaker === 'cardamom' && line.spoken.startsWith('Berry buns'),
    );
    const caption = repair.planned.find(
      (line) => line.speaker === 'cardamom' && line.spoken.startsWith('Berry buns'),
    )?.spoken;
    if (!caption) throw Error('Missing fixed Cardamom display caption');
    const display = {
      id: 'world-conversation:short-line' as DialogueNode['id'],
      type: 'line' as const,
      text: caption,
      speakerId: 'resident:cardamom' as CharacterId,
    };
    const cousin = { ...display, speakerId: 'resident:cinnamon' as CharacterId };
    expect(resolveVoiceBinding('dialogue:world-conversation-short', display)).toBe(
      cardamom ? cardamom.path.slice('public'.length) : null,
    );
    expect(resolveVoiceBinding('dialogue:world-conversation-short', cousin)).toBe(
      '/audio/voice/cinnamon/cinnamon-short-d3cc473ea5d6.mp3',
    );
  });
});
