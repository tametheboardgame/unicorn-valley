import { SAVE_STORAGE_KEY } from './saveSchema';

export const SAVE_BACKUP_STORAGE_KEY = `${SAVE_STORAGE_KEY}.backup`;
export const SAVE_SCHEMA_CHECKPOINT_STORAGE_KEY_PREFIX = `${SAVE_STORAGE_KEY}.schema.`;

export interface SaveRepository {
  read(): string | null;
  write(serialisedSave: string): void;
  remove(): void;
  readBackup?(): string | null;
  writeBackup?(serialisedSave: string): void;
  removeBackup?(): void;
  readSchemaCheckpoint?(schemaVersion: number): string | null;
  writeSchemaCheckpoint?(schemaVersion: number, serialisedSave: string): void;
  getSchemaCheckpointVersions?(): number[];
  getHighestSchemaCheckpointVersion?(): number | null;
  removeSchemaCheckpointsUpTo?(schemaVersion: number): void;
}

export interface KeyValueStorage {
  readonly length?: number;
  key?(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class LocalStorageSaveRepository implements SaveRepository {
  public constructor(
    private readonly storage: KeyValueStorage,
    private readonly storageKey: string = SAVE_STORAGE_KEY,
    private readonly backupStorageKey: string = `${storageKey}.backup`,
    private readonly schemaCheckpointPrefix: string = `${storageKey}.schema.`,
  ) {}

  public read(): string | null {
    return this.storage.getItem(this.storageKey);
  }

  public write(serialisedSave: string): void {
    this.storage.setItem(this.storageKey, serialisedSave);
  }

  public remove(): void {
    this.storage.removeItem(this.storageKey);
  }

  public readBackup(): string | null {
    return this.storage.getItem(this.backupStorageKey);
  }

  public writeBackup(serialisedSave: string): void {
    this.storage.setItem(this.backupStorageKey, serialisedSave);
  }

  public removeBackup(): void {
    this.storage.removeItem(this.backupStorageKey);
  }

  public readSchemaCheckpoint(schemaVersion: number): string | null {
    return this.storage.getItem(this.getSchemaCheckpointKey(schemaVersion));
  }

  public writeSchemaCheckpoint(schemaVersion: number, serialisedSave: string): void {
    this.storage.setItem(this.getSchemaCheckpointKey(schemaVersion), serialisedSave);
  }

  public getSchemaCheckpointVersions(): number[] {
    return this.getSchemaCheckpointKeys()
      .map((key) => this.readCheckpointVersion(key))
      .filter((schemaVersion): schemaVersion is number => schemaVersion !== null)
      .sort((left, right) => right - left);
  }

  public getHighestSchemaCheckpointVersion(): number | null {
    return this.getSchemaCheckpointVersions()[0] ?? null;
  }

  public removeSchemaCheckpointsUpTo(schemaVersion: number): void {
    for (const key of this.getSchemaCheckpointKeys()) {
      const checkpointVersion = this.readCheckpointVersion(key);
      if (checkpointVersion !== null && checkpointVersion <= schemaVersion) {
        this.storage.removeItem(key);
      }
    }
  }

  private getSchemaCheckpointKey(schemaVersion: number): string {
    return `${this.schemaCheckpointPrefix}${schemaVersion}`;
  }

  private getSchemaCheckpointKeys(): string[] {
    if (this.storage.length === undefined || !this.storage.key) {
      return [];
    }

    const keys: string[] = [];
    for (let index = 0; index < this.storage.length; index += 1) {
      const key = this.storage.key(index);
      if (key?.startsWith(this.schemaCheckpointPrefix)) {
        keys.push(key);
      }
    }
    return keys;
  }

  private readCheckpointVersion(key: string): number | null {
    const rawVersion = key.slice(this.schemaCheckpointPrefix.length);
    const schemaVersion = Number(rawVersion);
    return Number.isInteger(schemaVersion) && schemaVersion >= 0 ? schemaVersion : null;
  }
}

export function createBrowserSaveRepository(): LocalStorageSaveRepository {
  // Access to the localStorage getter itself can be denied (for example by a
  // privacy policy). Defer that access until a repository operation so the
  // SaveService recovery boundary can report it as a recoverable storage
  // failure instead of letting it escape while the service is constructed.
  const storage: KeyValueStorage = {
    get length() {
      return globalThis.localStorage.length;
    },
    key: (index) => globalThis.localStorage.key(index),
    getItem: (key) => globalThis.localStorage.getItem(key),
    setItem: (key, value) => globalThis.localStorage.setItem(key, value),
    removeItem: (key) => globalThis.localStorage.removeItem(key),
  };
  // Disposable review branch. Use its own storage, including backups, for each scenario.
  const params = new URLSearchParams(globalThis.location.search);
  const result = params.get('result');
  const outcome = result === 'finisher' || result === 'champion' ? result : 'finalist';
  const companion = params.get('luma') === 'home' ? 'home' : 'following';
  return new LocalStorageSaveRepository(
    storage,
    `unicorn-valley.wp06a-review.${outcome}.${companion}`,
  );
}
