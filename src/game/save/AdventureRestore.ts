import {
  ACCESSIBILITY_SETTINGS_STORAGE_KEY,
  normaliseAccessibilitySettings,
} from '../accessibility/AccessibilitySettings';
import { AUDIO_SETTINGS_STORAGE_KEY, normaliseAudioSettings } from '../audio/AudioSettings';
import { exportAdventure, inspectAdventure } from './AdventureTransfer';
import { type KeyValueStorage, LocalStorageSaveRepository } from './SaveRepository';
import { SaveService } from './SaveService';
import { CURRENT_SAVE_SCHEMA_VERSION, SAVE_STORAGE_KEY } from './saveSchema';

const RECOVERY_KEY = `${SAVE_STORAGE_KEY}.before-transfer`;

function preference(storage: KeyValueStorage, key: string) {
  const raw = storage.getItem(key);
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function recoveryFile(storage: KeyValueStorage) {
  return storage.getItem(RECOVERY_KEY);
}

// A null snapshot means a genuinely empty slot. Never overwrite unreadable data.
export function snapshotAdventure(storage: KeyValueStorage): string | null {
  const repository = new LocalStorageSaveRepository(storage);
  const result = exportAdventure(new SaveService(repository));
  if (
    result.status === 'empty' &&
    repository.read() === null &&
    repository.readBackup() === null &&
    repository.getSchemaCheckpointVersions().length === 0
  ) {
    return null;
  }
  if (result.status !== 'ready') throw new Error('Cannot read this adventure safely.');
  return JSON.stringify({
    ...JSON.parse(result.file),
    audio: normaliseAudioSettings(preference(storage, AUDIO_SETTINGS_STORAGE_KEY)),
    accessibility: normaliseAccessibilitySettings(
      preference(storage, ACCESSIBILITY_SETTINGS_STORAGE_KEY),
    ),
  });
}

export function confirmAdventure(storage: KeyValueStorage, file: string, reviewed: string | null) {
  try {
    const incoming = inspectAdventure(file);
    if (incoming.status !== 'valid') return 'invalid';
    const preferences = JSON.parse(file);
    const audio = normaliseAudioSettings(preferences.audio);
    const accessibility = normaliseAccessibilitySettings(preferences.accessibility);
    if (snapshotAdventure(storage) !== reviewed) return 'changed';
    if (reviewed !== null) {
      storage.setItem(RECOVERY_KEY, reviewed);
      if (recoveryFile(storage) !== reviewed) return 'failed';
    }
    const repository = new LocalStorageSaveRepository(storage);
    const service = new SaveService(repository);
    const result = service.restoreAdventure(incoming.save);
    if (result.status !== 'saved') return 'failed';
    const stored = repository.readSchemaCheckpoint(CURRENT_SAVE_SCHEMA_VERSION);
    if (stored !== JSON.stringify(result.save)) return 'unverified';
    try {
      if (preferences.audio) storage.setItem(AUDIO_SETTINGS_STORAGE_KEY, JSON.stringify(audio));
      if (preferences.accessibility) {
        storage.setItem(ACCESSIBILITY_SETTINGS_STORAGE_KEY, JSON.stringify(accessibility));
      }
    } catch {
      return 'partial';
    }
    return 'saved';
  } catch {
    return 'failed';
  }
}
