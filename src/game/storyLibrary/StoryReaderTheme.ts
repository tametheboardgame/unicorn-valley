/** Device-local reader appearance is separate from the Adventure save and reading progress. */
export type StoryReaderTheme = 'light' | 'dark';

export const READER_THEME_STORAGE_KEY = 'unicorn-valley:story-reader-theme:v1';

type ReaderThemeStorage = Pick<Storage, 'getItem' | 'setItem'>;

function resolveBrowserStorage(): ReaderThemeStorage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export class StoryReaderThemeStore {
  private current: StoryReaderTheme = 'light';
  private storageFailed = false;

  public constructor(
    private readonly storage: ReaderThemeStorage | null = resolveBrowserStorage(),
  ) {}

  public load(): StoryReaderTheme {
    if (!this.storage || this.storageFailed) return this.current;
    try {
      this.current = this.storage.getItem(READER_THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      this.storageFailed = true;
    }
    return this.current;
  }

  public save(theme: StoryReaderTheme): StoryReaderTheme {
    this.current = theme;
    try {
      this.storage?.setItem(READER_THEME_STORAGE_KEY, theme);
      this.storageFailed = false;
    } catch {
      // Appearance is non-critical. Retain the session's choice even when storage is blocked.
      this.storageFailed = true;
    }
    return this.current;
  }
}

let browserStore: StoryReaderThemeStore | null = null;

export function getBrowserStoryReaderThemeStore(): StoryReaderThemeStore {
  browserStore ??= new StoryReaderThemeStore();
  return browserStore;
}
