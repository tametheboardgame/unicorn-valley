import { describe, expect, it } from 'vitest';
import { AUDIO_CATALOGUE } from '../generated/audioCatalogue';
import type { DialogueNode } from './contentTypes';
import { DIALOGUES } from './placeholderContent';
import { resolveVoiceBinding, VOICE_BINDINGS } from './voiceBindings';

describe('SOUND static voice binding', () => {
  const node = {
    id: 'dialogue-node:pip-test',
    type: 'line',
    speakerId: 'character:pip',
    text: 'Hello, friend!',
  } as const satisfies DialogueNode;
  const key = 'dialogue:pip-test';
  const binding = { speakerId: node.speakerId, text: node.text, path: '/audio/voice/pip/test.mp3' };
  const entries = { 'dialogue:pip-test|dialogue-node:pip-test': binding };

  it('uses only an exact speaker, text and dialogue identity match', () => {
    expect(resolveVoiceBinding(key, node, entries)).toBe(binding.path);
    expect(resolveVoiceBinding(key, { ...node, text: 'Changed' }, entries)).toBeNull();
    expect(
      resolveVoiceBinding(key, { ...node, speakerId: 'character:willow' }, entries),
    ).toBeNull();
    expect(resolveVoiceBinding('dialogue:other', node, entries)).toBeNull();
  });

  it('matches every shipped voice asset to exact source dialogue, speaker and text', () => {
    const map = new Map<string, DialogueNode>();
    for (const dialogue of DIALOGUES) {
      for (const node of dialogue.nodes) map.set(`${dialogue.id}|${node.id}`, node);
    }
    for (const [key, binding] of Object.entries(VOICE_BINDINGS)) {
      const node = map.get(key);
      if (!node) throw new Error('Missing source dialogue node: ' + key);
      expect(resolveVoiceBinding(key.split('|')[0], node), key).toBe(binding.path);
      expect(
        AUDIO_CATALOGUE.some(
          (asset) => asset.id.startsWith('voice:') && asset.path === binding.path,
        ),
        key,
      ).toBe(true);
    }
    expect(Object.keys(VOICE_BINDINGS)).toContain(
      'dialogue:pip-welcome|dialogue-node:pip-welcome-hello',
    );
  });

  it('rejects generic dynamic identities and external paths', () => {
    expect(
      resolveVoiceBinding('dialogue:world-conversation-short', node, {
        'dialogue:world-conversation-short|dialogue-node:pip-test': binding,
      }),
    ).toBeNull();
    expect(
      resolveVoiceBinding(key, node, {
        'dialogue:pip-test|dialogue-node:pip-test': {
          ...binding,
          path: 'https://example.com/audio.mp3',
        },
      }),
    ).toBeNull();
  });
});
