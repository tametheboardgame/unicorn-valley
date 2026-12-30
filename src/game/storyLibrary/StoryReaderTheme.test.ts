import { describe, expect, it } from 'vitest';
import { READER_THEME_STORAGE_KEY, StoryReaderThemeStore } from './StoryReaderTheme';

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
}

describe('StoryReaderThemeStore', () => {
  it('defaults to the existing light appearance and persists choice separately from the Adventure save', () => {
    const storage = memoryStorage();
    storage.setItem('unicorn-valley.save', '{"storyReading":{"byStoryId":{}}}');
    const store = new StoryReaderThemeStore(storage);
    expect(store.load()).toBe('light');
    expect(store.save('dark')).toBe('dark');
    expect(storage.getItem(READER_THEME_STORAGE_KEY)).toBe('dark');
    expect(storage.getItem('unicorn-valley.save')).toBe('{"storyReading":{"byStoryId":{}}}');
    const reopened = new StoryReaderThemeStore(storage);
    expect(reopened.load()).toBe('dark');
    reopened.save('light');
    expect(new StoryReaderThemeStore(storage).load()).toBe('light');
  });

  it('falls back to light for invalid or missing stored values', () => {
    const storage = memoryStorage();
    storage.setItem(READER_THEME_STORAGE_KEY, 'not-a-theme');
    expect(new StoryReaderThemeStore(storage).load()).toBe('light');
  });

  it('preserves an in-memory selection if storage is unavailable or forbidden', () => {
    const unavailable = new StoryReaderThemeStore(null);
    expect(unavailable.load()).toBe('light');
    unavailable.save('dark');
    expect(unavailable.load()).toBe('dark');
    const forbidden = new StoryReaderThemeStore({
      getItem: () => {
        throw new Error('unavailable');
      },
      setItem: () => {
        throw new Error('forbidden');
      },
    });
    expect(forbidden.load()).toBe('light');
    forbidden.save('dark');
    expect(forbidden.load()).toBe('dark');
  });
});
