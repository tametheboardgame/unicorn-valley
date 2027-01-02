import { describe, expect, it } from 'vitest';
import { AUDIO_CATALOGUE, type AudioCatalogueEntry } from '../generated/audioCatalogue';
import { DialogueSession } from '../game/dialogue/DialogueSession';
import type { DialogueNode } from './contentTypes';
import { dialogueRegistry } from './registries';
import {
  CHOICE_VOICE_BINDINGS,
  LEGACY_NPC_VOICE_BINDINGS,
  resolveLegacyNpcVoiceBinding,
  resolveVoiceBinding,
  SHORT_VOICE_BINDINGS,
  VOICE_BINDINGS,
} from './voiceBindings';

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

  it('reuses the identical Willow opening and planting line without aliasing distinct text', () => {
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
      const node = prepared.getCurrentNode();
      if (node?.type !== 'line') throw new Error('Missing prepared follow-up');
      expect(
        resolveVoiceBinding(prepared.getDialogueId(), node, VOICE_BINDINGS, plannedCatalogue),
      ).toBe(`/audio/voice/willow/${node.id.slice('dialogue-node:'.length)}.mp3`);
      prepared.advanceLine();
    }
    const preparedPlant =
      VOICE_BINDINGS[
        'dialogue:willow-moonflowers-prepared|dialogue-node:willow-moonflowers-prepared-4'
      ];
    const returnedPlant =
      VOICE_BINDINGS[
        'dialogue:willow-moonflowers-return|dialogue-node:willow-moonflowers-return-2'
      ];
    expect(returnedPlant).toEqual(preparedPlant);
    expect(
      VOICE_BINDINGS['dialogue:willow-moonflowers-return|dialogue-node:willow-moonflowers-return-3']
        .path,
    ).not.toBe(
      VOICE_BINDINGS[
        'dialogue:willow-moonflowers-prepared|dialogue-node:willow-moonflowers-prepared-5'
      ].path,
    );
    expect(Object.keys(VOICE_BINDINGS)).toHaveLength(82);
    expect(plannedCatalogue).toHaveLength(80);
  });

  it('qualifies complete canonical reminder, result and follow-up routes for the same three voices', () => {
    const ids = [
      'dialogue:willow-moonflowers-reminder',
      'dialogue:willow-moonflowers-return',
      'dialogue:willow-moonflowers-followup',
      'dialogue:willow-moonflowers-friend-followup',
      'dialogue:nova-first-race-reminder',
      'dialogue:nova-first-race-result-win',
      'dialogue:nova-first-race-result-finish',
      'dialogue:nova-first-race-followup',
      'dialogue:ripple-brook-song-reminder',
      'dialogue:ripple-brook-song-return',
      'dialogue:ripple-brook-song-followup',
    ] as const;
    for (const id of ids) {
      const dialogue = dialogueRegistry.get(id);
      const session = new DialogueSession(dialogue);
      for (const expected of dialogue.nodes) {
        const node = session.getCurrentNode();
        if (node?.type !== 'line') throw new Error(`Missing quest line in ${id}`);
        expect(node.id).toBe(expected.id);
        expect(resolveVoiceBinding(id, node, VOICE_BINDINGS, plannedCatalogue)).toMatch(
          /^\/audio\/voice\/(willow|nova|ripple)\//,
        );
        session.advanceLine();
      }
      expect(session.isComplete()).toBe(true);
    }
  });

  it('binds Marigold choice prompts and all three exact branches without voicing a different choice', () => {
    const id = 'dialogue:marigold-picnic-intro';
    for (const choice of ['sunshine', 'moonflower', 'rainbow']) {
      const session = new DialogueSession(dialogueRegistry.get(id));
      const first = session.getCurrentNode();
      if (first?.type !== 'line') throw new Error('Missing picnic introduction');
      expect(resolveVoiceBinding(id, first, VOICE_BINDINGS, plannedCatalogue)).toBe(
        '/audio/voice/marigold/marigold-picnic-intro-1.mp3',
      );
      session.advanceLine();
      const prompt = session.getCurrentNode();
      if (prompt?.type !== 'choice') throw new Error('Missing picnic theme choice');
      expect(resolveVoiceBinding(id, prompt, VOICE_BINDINGS, plannedCatalogue)).toBe(
        '/audio/voice/marigold/marigold-picnic-theme-choice.mp3',
      );
      expect(
        resolveVoiceBinding(
          id,
          { ...prompt, prompt: 'Altered question' },
          VOICE_BINDINGS,
          plannedCatalogue,
        ),
      ).toBeNull();
      session.choose(choice);
      const picked = session.getCurrentNode();
      if (picked?.type !== 'line') throw new Error('Missing picnic theme reaction');
      expect(resolveVoiceBinding(id, picked, VOICE_BINDINGS, plannedCatalogue)).toBe(
        `/audio/voice/marigold/marigold-picnic-${choice}-picked.mp3`,
      );
      session.advanceLine();
      expect(session.isComplete()).toBe(true);
    }
  });

  it('binds Lumi introduction and follow-up as distinct registered lines', () => {
    for (const id of ['dialogue:lumi-starwell-intro', 'dialogue:lumi-starwell-followup'] as const) {
      const session = new DialogueSession(dialogueRegistry.get(id));
      while (!session.isComplete()) {
        const line = session.getCurrentNode();
        if (line?.type !== 'line') throw new Error('Missing Starwell line');
        expect(resolveVoiceBinding(id, line, VOICE_BINDINGS, plannedCatalogue)).toBe(
          `/audio/voice/lumi/${line.id.slice('dialogue-node:'.length)}.mp3`,
        );
        session.advanceLine();
      }
    }
  });

  it('covers all non-diagnostic registered Pip lines with a frozen matching binding', () => {
    const routes = dialogueRegistry
      .values()
      .filter((dialogue) => dialogue.id.startsWith('dialogue:pip-'));
    const lines = routes.flatMap((dialogue) =>
      dialogue.nodes
        .filter((node) => node.speakerId === 'character:pip')
        .map((node) => ({ dialogue, node })),
    );
    expect(lines).toHaveLength(22);
    for (const { dialogue, node } of lines) {
      expect(resolveVoiceBinding(dialogue.id, node)).toMatch(/^\/audio\/voice\/pip\//);
    }
  });

  it('allows only exact fixed authored Pip short messages, never arbitrary text or wrong speakers', () => {
    const pipShort = SHORT_VOICE_BINDINGS.filter((item) => item.speakerId === 'character:pip');
    expect(pipShort).toHaveLength(24);
    const catalogue = AUDIO_CATALOGUE;
    for (const item of pipShort) {
      const short = {
        ...node,
        id: 'world-conversation:short-line' as typeof node.id,
        text: item.text,
      };
      expect(
        resolveVoiceBinding('dialogue:world-conversation-short', short, VOICE_BINDINGS, catalogue),
      ).toBe(item.path);
      expect(
        resolveVoiceBinding(
          'dialogue:world-conversation-short',
          { ...short, text: `${short.text}!` },
          VOICE_BINDINGS,
          catalogue,
        ),
      ).toBeNull();
      expect(
        resolveVoiceBinding(
          'dialogue:world-conversation-short',
          { ...short, speakerId: 'character:willow' },
          VOICE_BINDINGS,
          catalogue,
        ),
      ).toBeNull();
      expect(
        resolveVoiceBinding('dialogue:world-conversation-short', short, VOICE_BINDINGS, []),
      ).toBeNull();
    }
  });

  it('covers every registered Willow and Nova line', () => {
    const speakers = ['character:willow', 'character:nova'];
    const lines = dialogueRegistry
      .values()
      .flatMap((dialogue) =>
        dialogue.nodes
          .filter((node) => speakers.includes(node.speakerId))
          .map((node) => ({ dialogue, node })),
      );
    expect(lines).toHaveLength(33);
    for (const { dialogue, node } of lines) {
      expect(resolveVoiceBinding(dialogue.id, node)).toMatch(/^\/audio\/voice\/(willow|nova)\//);
    }
  });

  it('matches every authored short resident line and alias to its exact existing local asset', () => {
    const keys = new Set<string>();
    for (const binding of SHORT_VOICE_BINDINGS) {
      const key = JSON.stringify([binding.speakerId, binding.text]);
      expect(keys.has(key), key).toBe(false);
      keys.add(key);
      const current = {
        ...node,
        id: 'world-conversation:short-line' as typeof node.id,
        speakerId: binding.speakerId as typeof node.speakerId,
        text: binding.text,
      };
      expect(resolveVoiceBinding('dialogue:world-conversation-short', current)).toBe(binding.path);
      expect(
        resolveVoiceBinding('dialogue:world-conversation-short', {
          ...current,
          text: `${current.text}!`,
        }),
      ).toBeNull();
      expect(
        resolveVoiceBinding('dialogue:world-conversation-short', current, VOICE_BINDINGS, []),
      ).toBeNull();
    }
  });

  it('voices every registered Pebble story line from the newly available local recording', () => {
    const lines = dialogueRegistry
      .values()
      .flatMap((dialogue) =>
        dialogue.nodes
          .filter((node) => node.speakerId === 'character:pebble')
          .map((node) => ({ dialogue, node })),
      );
    expect(lines).toHaveLength(7);
    for (const { dialogue, node } of lines)
      expect(resolveVoiceBinding(dialogue.id, node)).toMatch(/^\/audio\/voice\/pebble\//);
  });

  it('allows only exact authored choice prompts and response lines, not buttons or the wrong runtime kind', () => {
    for (const binding of CHOICE_VOICE_BINDINGS) {
      const speakerId = binding.speakerId as typeof node.speakerId;
      const choice = {
        id: 'world-conversation:short-choice' as typeof node.id,
        type: 'choice' as const,
        speakerId,
        prompt: binding.text,
        choices: [],
      };
      const reply = {
        ...node,
        id: 'world-conversation:short-choice:follow-up:3' as typeof node.id,
        speakerId,
        text: binding.text,
      };
      const correct = binding.kind === 'choice' ? choice : reply;
      const incorrect = binding.kind === 'choice' ? reply : choice;
      expect(resolveVoiceBinding('dialogue:world-conversation-choice', correct)).toBe(binding.path);
      expect(resolveVoiceBinding('dialogue:world-conversation-choice', incorrect)).toBeNull();
      expect(
        resolveVoiceBinding('dialogue:world-conversation-choice', correct, VOICE_BINDINGS, []),
      ).toBeNull();
    }
  });
  it('resolves only frozen legacy NPC reactions with exact speaker, full caption and existing media', () => {
    for (const binding of LEGACY_NPC_VOICE_BINDINGS) {
      expect(resolveLegacyNpcVoiceBinding(binding.speakerId, binding.text)).toBe(binding.path);
      expect(resolveLegacyNpcVoiceBinding(binding.speakerId, `${binding.text}!`)).toBeNull();
      expect(resolveLegacyNpcVoiceBinding('character:pip', binding.text)).toBeNull();
      expect(resolveLegacyNpcVoiceBinding(binding.speakerId, binding.text, [])).toBeNull();
    }
  });
  it('covers every non-diagnostic registered conversation and has no orphaned local voice clips', () => {
    const actual = AUDIO_CATALOGUE.filter((a) => a.id.startsWith('voice:'))
      .map((a) => a.path)
      .sort();
    const bound = [
      ...new Set(
        [
          ...Object.values(VOICE_BINDINGS),
          ...SHORT_VOICE_BINDINGS,
          ...CHOICE_VOICE_BINDINGS,
          ...LEGACY_NPC_VOICE_BINDINGS,
        ].map((b) => b.path),
      ),
    ].sort();
    expect(bound).toEqual(actual);
    for (const dialogue of dialogueRegistry.values()) {
      if (dialogue.id === 'dialogue:interaction-sample') continue;
      for (const node of dialogue.nodes)
        expect(resolveVoiceBinding(dialogue.id, node), `${dialogue.id}|${node.id}`).toMatch(
          /^\/audio\/voice\//,
        );
    }
    for (const entries of [
      SHORT_VOICE_BINDINGS,
      CHOICE_VOICE_BINDINGS,
      LEGACY_NPC_VOICE_BINDINGS,
    ]) {
      const keys = entries.map((e) =>
        JSON.stringify([e.speakerId, e.text, 'kind' in e ? e.kind : null]),
      );
      expect(new Set(keys).size).toBe(keys.length);
    }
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
