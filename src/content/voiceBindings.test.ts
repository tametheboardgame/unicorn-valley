import { describe, expect, it } from 'vitest';
import { AUDIO_CATALOGUE, type AudioCatalogueEntry } from '../generated/audioCatalogue';
import { DialogueSession } from '../game/dialogue/DialogueSession';
import type { DialogueNode } from './contentTypes';
import { dialogueRegistry } from './registries';
import { resolveVoiceBinding, VOICE_BINDINGS } from './voiceBindings';

function catalogueEntry(path: string): AudioCatalogueEntry {
  return { id: `voice:${path.slice('/audio/voice/'.length, -4)}`, path };
}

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
  const testCatalogue = [catalogueEntry(binding.path)];
  const plannedCatalogue = [...new Set(Object.values(VOICE_BINDINGS).map((b) => b.path))].map(
    catalogueEntry,
  );

  it('uses only an exact speaker, text, dialogue and node identity match', () => {
    expect(resolveVoiceBinding(key, node, entries, testCatalogue)).toBe(binding.path);
    expect(
      resolveVoiceBinding(key, { ...node, text: 'Changed' }, entries, testCatalogue),
    ).toBeNull();
    expect(
      resolveVoiceBinding(key, { ...node, speakerId: 'character:willow' }, entries, testCatalogue),
    ).toBeNull();
    expect(resolveVoiceBinding('dialogue:other', node, entries, testCatalogue)).toBeNull();
    expect(
      resolveVoiceBinding(key, { ...node, id: 'dialogue-node:other' }, entries, testCatalogue),
    ).toBeNull();
  });

  it('does not attempt an unavailable recording or a miscatalogued asset', () => {
    expect(resolveVoiceBinding(key, node, entries, [])).toBeNull();
    expect(
      resolveVoiceBinding(key, node, entries, [
        {
          id: 'sfx:pip/test',
          path: binding.path,
        },
      ]),
    ).toBeNull();
    expect(
      resolveVoiceBinding(key, node, entries, [
        {
          id: 'voice:pip/wrong-identity',
          path: binding.path,
        },
      ]),
    ).toBeNull();
    expect(
      resolveVoiceBinding(key, node, entries, [
        {
          id: testCatalogue[0].id,
          path: '/audio/voice/pip/wrong.mp3',
        },
      ]),
    ).toBeNull();
  });

  it('matches every planned binding to actual registered dialogue, speaker and frozen text', () => {
    const map = new Map<string, DialogueNode>();
    for (const dialogue of dialogueRegistry.values()) {
      for (const node of dialogue.nodes) map.set(`${dialogue.id}|${node.id}`, node);
    }
    for (const [key, binding] of Object.entries(VOICE_BINDINGS)) {
      const node = map.get(key);
      if (!node) throw new Error(`Missing source dialogue node: ${key}`);
      expect(
        resolveVoiceBinding(key.split('|')[0], node, VOICE_BINDINGS, plannedCatalogue),
        key,
      ).toBe(binding.path);
      // Exact runtime catalogue membership is the only source of availability.
      expect(resolveVoiceBinding(key.split('|')[0], node), key).toBe(
        AUDIO_CATALOGUE.some(
          (asset) => asset.id === catalogueEntry(binding.path).id && asset.path === binding.path,
        )
          ? binding.path
          : null,
      );
    }

    // Previously approved Pip must remain present and unmodified, not optional.
    const pipKey = 'dialogue:pip-welcome|dialogue-node:pip-welcome-hello';
    expect(VOICE_BINDINGS[pipKey]?.path).toBe('/audio/voice/pip/welcome-hello.mp3');
    const pip = map.get(pipKey);
    if (!pip) throw new Error('Approved Pip dialogue missing');
    expect(resolveVoiceBinding('dialogue:pip-welcome', pip)).toBe(
      '/audio/voice/pip/welcome-hello.mp3',
    );
  });

  it('follows every new registered introduction in actual dialogue progression order', () => {
    const routes = [
      { dialogueId: 'dialogue:willow-moonflowers-intro', speaker: 'willow', nodes: 3 },
      { dialogueId: 'dialogue:nova-first-race-intro', speaker: 'nova', nodes: 3 },
      { dialogueId: 'dialogue:ripple-brook-song-intro', speaker: 'ripple', nodes: 2 },
      { dialogueId: 'dialogue:pebble-odd-things-intro', speaker: 'pebble', nodes: 3 },
    ] as const;
    for (const route of routes) {
      const session = new DialogueSession(dialogueRegistry.get(route.dialogueId));
      for (let index = 1; index <= route.nodes; index++) {
        const current = session.getCurrentNode();
        if (current?.type !== 'line') throw new Error('Missing introduction line');
        expect(current.speakerId).toBe(`character:${route.speaker}`);
        expect(
          resolveVoiceBinding(session.getDialogueId(), current, VOICE_BINDINGS, plannedCatalogue),
        ).toBe(
          `/audio/voice/${route.speaker}/${route.dialogueId.slice('dialogue:'.length)}-${index}.mp3`,
        );
        session.advanceLine();
      }
      expect(session.isComplete()).toBe(true);
    }
  });

  it('reuses exactly the identical Willow prepared opening, not its subsequent different lines', () => {
    const prepared = new DialogueSession(
      dialogueRegistry.get('dialogue:willow-moonflowers-prepared'),
    );
    const opening = prepared.getCurrentNode();
    if (opening?.type !== 'line') throw new Error('Missing prepared opening');
    expect(
      resolveVoiceBinding(prepared.getDialogueId(), opening, VOICE_BINDINGS, plannedCatalogue),
    ).toBe('/audio/voice/willow/willow-moonflowers-intro-1.mp3');
    prepared.advanceLine();
    while (!prepared.isComplete()) {
      const current = prepared.getCurrentNode();
      if (current?.type !== 'line') throw new Error('Missing prepared followup');
      expect(
        resolveVoiceBinding(prepared.getDialogueId(), current, VOICE_BINDINGS, plannedCatalogue),
      ).toBeNull();
      prepared.advanceLine();
    }
    // 1 approved Pip + 11 new unique recordings; one explicit exact Willow alias.
    expect(Object.keys(VOICE_BINDINGS)).toHaveLength(13);
    expect(plannedCatalogue).toHaveLength(12);
  });

  it('rejects generic dynamic identities and external paths', () => {
    for (const generic of [
      'dialogue:world-conversation-short',
      'dialogue:world-conversation-choice',
    ]) {
      expect(
        resolveVoiceBinding(
          generic,
          node,
          {
            [`${generic}|dialogue-node:pip-test`]: binding,
          },
          testCatalogue,
        ),
      ).toBeNull();
    }
    expect(
      resolveVoiceBinding(
        key,
        node,
        {
          'dialogue:pip-test|dialogue-node:pip-test': {
            ...binding,
            path: 'https://example.com/audio.mp3',
          },
        },
        testCatalogue,
      ),
    ).toBeNull();
  });
});
