import { describe, expect, it } from 'vitest';
import { MUSIC_SETTINGS_LAYOUT, musicSettingsControlTop } from './MusicSettingsLayout';

describe('Music settings geometry', () => {
  it('leaves room for a focused native picker at standard and compact canvas sizes', () => {
    const top = MUSIC_SETTINGS_LAYOUT.chosenTop + 62 + MUSIC_SETTINGS_LAYOUT.gap;
    const height = MUSIC_SETTINGS_LAYOUT.trackHeight;
    for (const scale of [0.625, 0.8, 1, 1.35]) {
      const controlTop = musicSettingsControlTop(top + height / 2, height, 44, scale);
      const captionBottom = top + MUSIC_SETTINGS_LAYOUT.labelOffset + 11;
      const controlBottom = controlTop + 44 / Math.min(1, scale);
      expect((controlTop - captionBottom) * scale).toBeGreaterThanOrEqual(5);
      expect((top + height - controlBottom) * scale).toBeGreaterThanOrEqual(5);
    }
  });

  it('the three Music rows leave space before status text and Done', () => {
    const end =
      MUSIC_SETTINGS_LAYOUT.chosenTop +
      62 +
      MUSIC_SETTINGS_LAYOUT.trackHeight +
      MUSIC_SETTINGS_LAYOUT.volumeHeight +
      MUSIC_SETTINGS_LAYOUT.gap * 2;
    expect(end).toBeLessThan(550);
  });
});
