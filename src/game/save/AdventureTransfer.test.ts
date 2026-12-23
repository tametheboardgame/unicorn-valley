import { describe, expect, it, vi } from 'vitest';
import { confirmAdventure, recoveryFile, snapshotAdventure } from './AdventureRestore';
import { exportAdventure, inspectAdventure } from './AdventureTransfer';
import { createDefaultSave } from './createDefaultSave';
import { SaveService } from './SaveService';
import { CURRENT_SAVE_SCHEMA_VERSION, SAVE_STORAGE_KEY } from './saveSchema';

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

class Slot {
  private readonly values = new Map<string, string>();

  public get length(): number {
    return this.values.size;
  }

  public key(index: number): string | null {
    return [...this.values.keys()][index] ?? null;
  }

  public getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  public setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  public removeItem(key: string): void {
    this.values.delete(key);
  }
}

function slot(name: string) {
  const storage = new Slot();
  const save = createDefaultSave();
  save.profile.name = name;
  save.inventory.itemQuantities['item:rainbow-run-sparkle'] = 73;
  storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(save));
  return storage;
}

describe('Confirmed transfers', () => {
  it('preserves the source, transfers settings and supports a reviewed rollback', () => {
    const source = slot('Comet');
    const audio = 'unicorn-valley:audio-settings:v1';
    source.setItem(audio, '{"muted":true}');
    const file = snapshotAdventure(source) ?? '';
    const destination = slot('Pip');
    const reviewed = snapshotAdventure(destination);
    expect(recoveryFile(destination)).toBeNull();
    expect(confirmAdventure(destination, file, reviewed)).toBe('saved');
    expect(snapshotAdventure(source)).toBe(file);
    expect(recoveryFile(destination)).toBe(reviewed);
    const restored = snapshotAdventure(destination);
    expect(JSON.parse(restored ?? '{}').save.profile.name).toBe('Comet');
    expect(JSON.parse(restored ?? '{}').save.inventory.itemQuantities).toMatchObject({
      'item:rainbow-run-sparkle': 73,
    });
    expect(JSON.parse(destination.getItem(audio) ?? '{}').muted).toBe(true);
    const backup = recoveryFile(destination) ?? '';
    expect(confirmAdventure(destination, backup, restored)).toBe('saved');
    expect(JSON.parse(snapshotAdventure(destination) ?? '{}').save.profile.name).toBe('Pip');
  });

  it('keeps markings, arcade progress and reading preferences on a fresh device', () => {
    const save = createDefaultSave();
    save.profile.name = 'Comet';
    save.profile.appearance = { marking: 'heart', markingColour: '#fff000' };
    save.activities.starlightArcade = { tickets: 120, crossingCleared: 6 };
    save.storyReading.preferences.fontSize = 24;
    const source = new Slot();
    source.setItem(SAVE_STORAGE_KEY, JSON.stringify(save));
    const file = snapshotAdventure(source) ?? '';
    for (const target of [new Slot(), slot('Pip')]) {
      expect(confirmAdventure(target, file, snapshotAdventure(target))).toBe('saved');
      const restored = inspectAdventure(snapshotAdventure(target) ?? '');
      expect(restored.status).toBe('valid');
      if (restored.status !== 'valid') return;
      expect(restored.save.profile.appearance).toEqual(save.profile.appearance);
      expect(restored.save.activities.starlightArcade).toEqual(save.activities.starlightArcade);
      expect(restored.save.storyReading.preferences.fontSize).toBe(24);
    }
  });

  it('blocks damaged, future or changed destinations and corrupt files', () => {
    const file = snapshotAdventure(slot('Comet')) ?? '';
    const target = new Slot();
    expect(confirmAdventure(target, '{', null)).toBe('invalid');
    expect(target.length).toBe(0);
    for (const raw of ['{', '{"schemaVersion":999}']) {
      target.setItem(SAVE_STORAGE_KEY, raw);
      expect(confirmAdventure(target, file, null)).toBe('failed');
      expect(target.getItem(SAVE_STORAGE_KEY)).toBe(raw);
    }
    expect(confirmAdventure(slot('Pip'), file, null)).toBe('changed');
  });

  it('leaves the previous adventure playable if backup or checkpoint storage fails', () => {
    const file = snapshotAdventure(slot('Comet')) ?? '';
    for (const suffix of ['.before-transfer', `.schema.${CURRENT_SAVE_SCHEMA_VERSION}`]) {
      const target = slot('Pip');
      const reviewed = snapshotAdventure(target);
      const write = target.setItem.bind(target);
      vi.spyOn(target, 'setItem').mockImplementation((key, value) => {
        if (key.endsWith(suffix)) throw new Error('Full');
        write(key, value);
      });
      expect(confirmAdventure(target, file, reviewed)).toBe('failed');
      expect(snapshotAdventure(target)).toBe(reviewed);
    }
  });
});
