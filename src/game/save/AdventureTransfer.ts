import type { SaveService } from './SaveService';
import type { SaveGame } from './saveSchema';
import { isSaveGame } from './saveValidation';

const FORMAT = 'everhorn-adventure';
const VERSION = 1;

type ExportResult =
  | { status: 'ready'; file: string }
  | { status: 'empty' | 'storage-failed' | 'blocked-newer-version' | 'invalid' };

type Review = { status: 'valid'; save: SaveGame } | { status: 'invalid' | 'unsupported-format' };

// Read through the normal checkpoint and backup selection without repairing the old browser.
export function exportAdventure(service: Pick<SaveService, 'loadWithResult'>): ExportResult {
  const result = service.loadWithResult({ repairStorage: false });
  if (result.status !== 'loaded') return { status: result.status };
  if (!isSaveGame(result.save)) return { status: 'invalid' };
  const file = JSON.stringify({ format: FORMAT, version: VERSION, save: result.save });
  return { status: 'ready', file };
}

// Review never receives a destination repository or permission to write.
export function inspectAdventure(file: string): Review {
  let value: unknown;
  try {
    value = JSON.parse(file);
  } catch {
    return { status: 'invalid' };
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { status: 'invalid' };
  if (!('format' in value) || value.format !== FORMAT) return { status: 'invalid' };
  if (!('version' in value) || value.version !== VERSION) return { status: 'unsupported-format' };
  if (!('save' in value) || !isSaveGame(value.save)) return { status: 'invalid' };
  return { status: 'valid', save: value.save };
}
