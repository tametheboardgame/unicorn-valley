import { describe, expect, it, vi } from 'vitest';
import { exportAdventure, inspectAdventure } from './AdventureTransfer';
import { createDefaultSave } from './createDefaultSave';
import { SaveService } from './SaveService';
import { CURRENT_SAVE_SCHEMA_VERSION } from './saveSchema';

describe('Everhorn adventure transfer', () => {
  it('exports the authoritative checkpoint without repairing the old browser', () => {
    const primary = createDefaultSave();
    const latest = createDefaultSave();
    latest.profile.name = 'Comet';
    latest.profile.currentLocationId = 'location:starlight-beach';
    latest.storyReading.preferences.fontSize = 24;
    const write = vi.fn();
    const service = new SaveService({
      read: () => JSON.stringify(primary),
      readSchemaCheckpoint: () => JSON.stringify(latest),
      write,
      writeBackup: write,
      writeSchemaCheckpoint: write,
      remove: write,
    });

    const result = exportAdventure(service);
    expect(result.status).toBe('ready');
    if (result.status !== 'ready') return;
    const inspected = inspectAdventure(result.file);
    expect(inspected.status).toBe('valid');
    if (inspected.status !== 'valid') return;
    expect(inspected.save.profile.name).toBe('Comet');
    expect(inspected.save.profile.currentLocationId).toBe('location:starlight-beach');
    expect(inspected.save.storyReading.preferences.fontSize).toBe(24);
    expect(inspected.save).toEqual(service.loadWithResult({ repairStorage: false }).save);
    expect(write).not.toHaveBeenCalled();
  });

  it('refuses unreadable storage, empty slots and newer saves', () => {
    for (const status of ['empty', 'storage-failed', 'blocked-newer-version'] as const) {
      const loadWithResult = vi.fn(() => ({ status, save: null }));
      expect(exportAdventure({ loadWithResult })).toEqual({ status });
      expect(loadWithResult).toHaveBeenCalledWith({ repairStorage: false });
    }
  });

  it('rejects malformed, unrelated and incompatible files without writing', () => {
    const save = createDefaultSave();
    const envelope = { format: 'everhorn-adventure', version: 1, save };
    for (const file of ['{', 'null', '[]', JSON.stringify(save), '{"format":"other"}']) {
      expect(inspectAdventure(file).status).toBe('invalid');
    }
    const future = { ...envelope, version: 2 };
    expect(inspectAdventure(JSON.stringify(future)).status).toBe('unsupported-format');
    const broken = { ...envelope, save: { ...save, inventory: null } };
    expect(inspectAdventure(JSON.stringify(broken)).status).toBe('invalid');
    save.schemaVersion = CURRENT_SAVE_SCHEMA_VERSION + 1;
    expect(inspectAdventure(JSON.stringify(envelope)).status).toBe('invalid');
  });
});
