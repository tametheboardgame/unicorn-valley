import { WORLD } from '../../content/everhorn';
import { type GameEventMap, type TypedEventBus, gameEventBus } from '../events/GameEventBus';
import { createDefaultSave } from './createDefaultSave';
import { reconcileSaveGame } from './reconcileSaveGame';
import type { SaveRepository } from './SaveRepository';
import { migrateSaveRecord } from './saveMigrations';
import { CURRENT_SAVE_SCHEMA_VERSION, type SaveGame } from './saveSchema';
import { isSaveGame } from './saveValidation';

export type Clock = () => string;
export type SaveWriteStatus = 'saved' | 'blocked-newer-version' | 'storage-failed';

export interface SaveWriteResult {
  status: SaveWriteStatus;
  save: SaveGame;
}

export type SaveReadResult =
  | { status: 'loaded'; save: SaveGame }
  | { status: 'empty'; save: null }
  | { status: 'blocked-newer-version'; save: null }
  | { status: 'storage-failed'; save: null };

export class UnsupportedSaveVersionError extends Error {
  public constructor() {
    super(`This save was created by a newer version of ${WORLD}.`);
    this.name = 'UnsupportedSaveVersionError';
  }
}

export class SaveStorageUnavailableError extends Error {
  public constructor() {
    super('Your adventure could not be saved. Please try again.');
    this.name = 'SaveStorageUnavailableError';
  }
}

const systemClock: Clock = () => new Date().toISOString();

interface DecodedSave {
  save: SaveGame;
  sourceVersion: number;
  serialisedCurrent: string;
}

interface StoredSave {
  serialised: string;
  decoded: DecodedSave;
}

function readSchemaVersion(value: unknown): number | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null;
  }

  const schemaVersion = (value as Record<string, unknown>).schemaVersion;
  return Number.isInteger(schemaVersion) ? (schemaVersion as number) : null;
}

function readSerialisedSchemaVersion(serialisedSave: string): number | null {
  try {
    return readSchemaVersion(JSON.parse(serialisedSave) as unknown);
  } catch {
    return null;
  }
}

export class SaveService {
  public constructor(
    private readonly repository: SaveRepository,
    private readonly events: TypedEventBus<GameEventMap> = gameEventBus,
    private readonly now: Clock = systemClock,
  ) {}

  public createNewGame(): SaveGame {
    return createDefaultSave(this.now());
  }

  public resetToNewGameWithResult(): SaveWriteResult {
    const result = this.commitSave(this.createNewGame(), true);
    if (result.status !== 'saved') {
      return result;
    }

    this.tryRemoveBackup();
    return result;
  }

  public hasUnsupportedSaveVersion(): boolean {
    try {
      if (this.hasFutureSchemaCheckpoint()) {
        return true;
      }

      const serialisedPrimary = this.repository.read();
      return serialisedPrimary !== null && this.isFutureVersion(serialisedPrimary);
    } catch {
      return false;
    }
  }

  public load(): SaveGame | null {
    const result = this.loadWithResult();
    if (result.status === 'storage-failed') {
      throw new SaveStorageUnavailableError();
    }
    return result.save;
  }

  /** Set repairStorage to false when reading a save outside an Adventure session. */
  public loadWithResult({
    repairStorage = true,
  }: {
    repairStorage?: boolean;
  } = {}): SaveReadResult {
    try {
      return this.loadFromRepository(repairStorage);
    } catch {
      return { status: 'storage-failed', save: null };
    }
  }

  private loadFromRepository(repairStorage: boolean): SaveReadResult {
    if (this.hasFutureSchemaCheckpoint()) {
      return { status: 'blocked-newer-version', save: null };
    }

    const serialisedPrimary = this.repository.read();
    if (serialisedPrimary !== null && this.isFutureVersion(serialisedPrimary)) {
      return { status: 'blocked-newer-version', save: null };
    }

    const checkpoint = this.readCurrentCheckpoint();

    if (checkpoint) {
      // The verified current checkpoint is authoritative. Do not decode an
      // unused primary or rewrite a primary that is already in sync on reads.
      if (repairStorage && serialisedPrimary !== checkpoint.decoded.serialisedCurrent) {
        this.tryWritePrimary(checkpoint.decoded.serialisedCurrent);
      }
      return { status: 'loaded', save: checkpoint.decoded.save };
    }

    const primary = this.decodeStored(serialisedPrimary);
    if (primary) {
      if (repairStorage && primary.decoded.sourceVersion < CURRENT_SAVE_SCHEMA_VERSION) {
        this.persistMigrationBestEffort(primary.serialised, primary.decoded);
      }
      return { status: 'loaded', save: primary.decoded.save };
    }

    const recovered = this.recoverFromBackup(repairStorage);
    return recovered ? { status: 'loaded', save: recovered } : { status: 'empty', save: null };
  }

  public save(save: SaveGame): SaveGame {
    const result = this.saveWithResult(save);
    if (result.status === 'blocked-newer-version') {
      throw new UnsupportedSaveVersionError();
    }
    if (result.status === 'storage-failed') {
      throw new SaveStorageUnavailableError();
    }
    return result.save;
  }

  public saveWithResult(save: SaveGame): SaveWriteResult {
    return this.commitSave(save, false);
  }

  /** Explicit replacement keeps the recovery record and the incoming unicorn's identity. */
  public restoreAdventure(save: SaveGame): SaveWriteResult {
    if (!isSaveGame(save)) return { status: 'storage-failed', save };
    return this.commitSave(save, true);
  }

  private commitSave(save: SaveGame, reset: boolean): SaveWriteResult {
    let result: SaveWriteResult;
    try {
      result = this.saveToRepository(save, reset);
    } catch {
      return { status: 'storage-failed', save };
    }

    if (result.status === 'saved') {
      try {
        this.events.emit('SAVE_COMPLETED', {
          schemaVersion: result.save.schemaVersion,
          savedAt: result.save.lastSavedAt,
        });
      } catch {
        // The save is already committed. A dependent listener must not turn that
        // success into a failed purchase that invites the player to pay again.
      }
    }

    return result;
  }

  private saveToRepository(save: SaveGame, reset: boolean): SaveWriteResult {
    const savedAt = this.now();
    const reconciledSave = reconcileSaveGame(save);
    const nextSave: SaveGame = {
      ...reconciledSave,
      schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      lastSavedAt: savedAt,
    };

    if (this.hasFutureSchemaCheckpoint()) {
      return { status: 'blocked-newer-version', save: nextSave };
    }

    const currentPrimary = this.repository.read();
    if (currentPrimary !== null && this.isFutureVersion(currentPrimary)) {
      return { status: 'blocked-newer-version', save: nextSave };
    }

    const previous = this.readPreferredCurrentRecord(currentPrimary);
    // Only New Game or a confirmed transfer may clear a named unicorn's identity.
    // Use the same authoritative checkpoint as recovery, including absent legacy fields.
    const prior = previous?.decoded.save.profile;
    if (!reset && prior?.name) {
      const profile = nextSave.profile;
      if (!profile.name) profile.name = prior.name;
      const appearance = { ...profile.appearance };
      for (const key of ['marking', 'markingColour'] as const) {
        if (prior.appearance[key] === undefined) delete appearance[key];
        else appearance[key] = prior.appearance[key];
      }
      profile.appearance = appearance;
    }
    const backupStored = previous === null || this.tryWriteBackup(previous.serialised);
    const serialisedNext = JSON.stringify(nextSave);
    const supportsCheckpoints = this.repository.writeSchemaCheckpoint !== undefined;
    if (supportsCheckpoints && !this.tryWriteCheckpoint(serialisedNext)) {
      return { status: 'storage-failed', save: nextSave };
    }

    if (this.hasFutureSchemaCheckpoint()) {
      return { status: 'blocked-newer-version', save: nextSave };
    }

    if (!supportsCheckpoints) {
      if (!backupStored || !this.tryWritePrimary(serialisedNext)) {
        return { status: 'storage-failed', save: nextSave };
      }
    } else if (backupStored) {
      this.tryWritePrimary(serialisedNext);
    }

    return { status: 'saved', save: nextSave };
  }

  public clear(): void {
    try {
      const currentPrimary = this.repository.read();
      if (
        this.hasFutureSchemaCheckpoint() ||
        (currentPrimary !== null && this.isFutureVersion(currentPrimary))
      ) {
        return;
      }

      this.repository.remove();
      this.repository.removeBackup?.();
      this.repository.removeSchemaCheckpointsUpTo?.(CURRENT_SAVE_SCHEMA_VERSION);
    } catch {
      // Unreadable storage is not empty storage. Preserve it for a later retry.
    }
  }

  private hasFutureSchemaCheckpoint(): boolean {
    for (const schemaVersion of this.getFutureSchemaCheckpointVersions()) {
      const serialisedCheckpoint = this.repository.readSchemaCheckpoint?.(schemaVersion) ?? null;
      if (
        serialisedCheckpoint !== null &&
        readSerialisedSchemaVersion(serialisedCheckpoint) === schemaVersion
      ) {
        return true;
      }
    }
    return false;
  }

  private getFutureSchemaCheckpointVersions(): number[] {
    const discoveredVersions = this.repository.getSchemaCheckpointVersions?.();
    if (discoveredVersions) {
      return discoveredVersions.filter(
        (schemaVersion) => schemaVersion > CURRENT_SAVE_SCHEMA_VERSION,
      );
    }

    const highestVersion = this.repository.getHighestSchemaCheckpointVersion?.() ?? null;
    return highestVersion !== null && highestVersion > CURRENT_SAVE_SCHEMA_VERSION
      ? [highestVersion]
      : [];
  }

  private isFutureVersion(serialisedSave: string): boolean {
    const version = readSerialisedSchemaVersion(serialisedSave);
    return version !== null && version > CURRENT_SAVE_SCHEMA_VERSION;
  }

  private decodeStored(serialisedSave: string | null): StoredSave | null {
    if (serialisedSave === null) {
      return null;
    }
    const decoded = this.decode(serialisedSave);
    return decoded ? { serialised: serialisedSave, decoded } : null;
  }

  private decode(serialisedSave: string): DecodedSave | null {
    let parsedSave: unknown;
    try {
      parsedSave = JSON.parse(serialisedSave) as unknown;
    } catch {
      return null;
    }

    const sourceVersion = readSchemaVersion(parsedSave);
    if (sourceVersion === null) {
      return null;
    }

    const migratedSave = migrateSaveRecord(parsedSave);
    if (!migratedSave || !isSaveGame(migratedSave)) {
      return null;
    }

    const save = reconcileSaveGame(migratedSave);
    return {
      save,
      sourceVersion,
      serialisedCurrent: JSON.stringify(save),
    };
  }

  private readCurrentCheckpoint(): StoredSave | null {
    const serialisedCheckpoint =
      this.repository.readSchemaCheckpoint?.(CURRENT_SAVE_SCHEMA_VERSION) ?? null;
    const checkpoint = this.decodeStored(serialisedCheckpoint);
    return checkpoint?.decoded.sourceVersion === CURRENT_SAVE_SCHEMA_VERSION ? checkpoint : null;
  }

  private readPreferredCurrentRecord(serialisedPrimary: string | null): StoredSave | null {
    return this.readCurrentCheckpoint() ?? this.decodeStored(serialisedPrimary);
  }

  private persistMigrationBestEffort(serialisedSource: string, decoded: DecodedSave): void {
    if (!this.tryWriteBackup(serialisedSource)) {
      return;
    }
    if (!this.tryWriteCheckpoint(decoded.serialisedCurrent) || this.hasFutureSchemaCheckpoint()) {
      return;
    }
    this.tryWritePrimary(decoded.serialisedCurrent);
  }

  private recoverFromBackup(repairStorage: boolean): SaveGame | null {
    const serialisedBackup = this.repository.readBackup?.() ?? null;
    const backup = this.decodeStored(serialisedBackup);
    if (!backup) {
      return null;
    }

    if (
      repairStorage &&
      this.tryWriteCheckpoint(backup.decoded.serialisedCurrent) &&
      !this.hasFutureSchemaCheckpoint()
    ) {
      this.tryWritePrimary(backup.decoded.serialisedCurrent);
    }
    return backup.decoded.save;
  }

  private tryWriteBackup(serialisedSave: string): boolean {
    if (!this.repository.writeBackup) {
      return true;
    }
    try {
      this.repository.writeBackup(serialisedSave);
      return true;
    } catch {
      return false;
    }
  }

  private tryWriteCheckpoint(serialisedSave: string): boolean {
    if (!this.repository.writeSchemaCheckpoint) {
      return true;
    }
    try {
      this.repository.writeSchemaCheckpoint(CURRENT_SAVE_SCHEMA_VERSION, serialisedSave);
      return true;
    } catch {
      return false;
    }
  }

  private tryWritePrimary(serialisedSave: string): boolean {
    try {
      this.repository.write(serialisedSave);
      return true;
    } catch {
      return false;
    }
  }

  private tryRemoveBackup(): void {
    try {
      this.repository.removeBackup?.();
    } catch {
      // A stale recovery backup is preferable to failing a new-game reset that already checkpointed.
    }
  }
}
