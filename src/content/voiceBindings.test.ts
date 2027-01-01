import { describe, expect, it } from 'vitest';
import type { DialogueNode } from './contentTypes';
import { resolveVoiceBinding } from './voiceBindings';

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
