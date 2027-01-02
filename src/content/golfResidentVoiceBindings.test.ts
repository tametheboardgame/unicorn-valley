import { describe, expect, it } from 'vitest';
import { MOONBEAM_GOLF_RESIDENTS } from '../game/population/MoonbeamGolfResidents';
import { VOICE_CATALOGUE } from '../generated/voiceCatalogue';
import type { CharacterId, DialogueNode } from './contentTypes';
import { resolveVoiceBinding } from './voiceBindings';
import repair from '../../docs/work-packages/SOUND-VOICE-GOLF-RESIDENTS.json';

describe('Moonbeam Golf resident voice bindings', () => {
  it('exactly accounts for all six rotating native Talk captions and no other text', () => {
    const exact = MOONBEAM_GOLF_RESIDENTS.flatMap((resident) =>
      resident.talk.lines.map((text) => JSON.stringify([resident.id, text])),
    ).sort();
    expect(repair.planned.map((r) => JSON.stringify([r.speakerId, r.spoken])).sort()).toEqual(
      exact,
    );
    expect(exact).toHaveLength(6);
    expect(new Set(exact).size).toBe(6);
    for (const r of repair.planned) {
      const asset = repair.shipped.find((a) => a.name === r.name);
      const path = asset ? asset.path.slice('public'.length) : null;
      if (asset) expect(VOICE_CATALOGUE.some((entry) => entry.path === path)).toBe(true);
      const node: DialogueNode = {
        id: 'world-conversation:short-line' as DialogueNode['id'],
        type: 'line',
        speakerId: r.speakerId as CharacterId,
        text: r.spoken,
      };
      const dialogue = 'dialogue:world-conversation-short';
      expect(resolveVoiceBinding(dialogue, node)).toBe(path);
      expect(resolveVoiceBinding(dialogue, { ...node, text: r.spoken + '!' })).toBeNull();
      expect(
        resolveVoiceBinding(dialogue, {
          ...node,
          speakerId: 'resident:unbound-example' as CharacterId,
        }),
      ).toBeNull();
    }
  });
});
