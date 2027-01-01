import type { DialogueNode } from './contentTypes';

export interface VoiceBinding {
  speakerId: string;
  text: string;
  path: string;
}

/** A clip must match the stable dialogue/node identity and exact current text.
 * Generic runtime short-line aliases deliberately have no voice entry.
 * Assets are static, local, and demand-loaded by the shared audio owner.
 */
export const VOICE_BINDINGS: Readonly<Record<string, VoiceBinding>> = {
  'dialogue:pip-welcome|dialogue-node:pip-welcome-hello': {
    speakerId: 'character:pip',
    text: "Oh! Hello! I'm Pip. I'm a glimmerling. Sorry about the smoke. I was practising a dramatic entrance!",
    path: '/audio/voice/pip/welcome-hello.mp3',
  },
};

export function resolveVoiceBinding(
  dialogueId: string,
  node: DialogueNode,
  bindings: Readonly<Record<string, VoiceBinding>> = VOICE_BINDINGS,
): string | null {
  if (
    dialogueId === 'dialogue:world-conversation-short' ||
    dialogueId === 'dialogue:world-conversation-choice'
  )
    return null;
  const binding = bindings[dialogueId + '|' + node.id];
  const text = node.type === 'line' ? node.text : node.prompt;
  return binding?.speakerId === node.speakerId &&
    binding.text === text &&
    /^\/audio\/voice\/[a-z0-9/-]+\.mp3$/.test(binding.path)
    ? binding.path
    : null;
}
