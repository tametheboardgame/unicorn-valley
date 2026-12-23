import { preventPhaserPointerInput } from '../input/PointerTouchInputAdapter';
import { confirmAdventure, recoveryFile, snapshotAdventure } from '../save/AdventureRestore';
import { inspectAdventure } from '../save/AdventureTransfer';
import './adventureTransfer.css';

function describe(file: string | null) {
  if (!file) return 'No adventure here yet.';
  const result = inspectAdventure(file);
  if (result.status !== 'valid') return 'Unreadable adventure';
  const { profile, lastSavedAt } = result.save;
  // Show the saved location without importing the world's routing and map modules.
  const place = profile.currentLocationId
    .replace(/^location:/, '')
    .replaceAll('-', ' ')
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
  const time = new Date(lastSavedAt).toLocaleString();
  return `${profile.name || 'Unicorn'} · ${time} · ${place}`;
}

function download(file: string, name: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([file], { type: 'application/json' }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

export function openAdventureTransfer() {
  const dialog = document.createElement('dialog');
  preventPhaserPointerInput(dialog);
  dialog.className = 'adventure-transfer';
  dialog.setAttribute('aria-label', 'Transfer adventure');
  const title = document.createElement('h2');
  title.textContent = 'Transfer adventure';
  const hint = document.createElement('p');
  hint.textContent = 'Close other game tabs before transferring.';
  const current = document.createElement('p');
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  const chooser = document.createElement('input');
  chooser.type = 'file';
  chooser.accept = '.json,application/json';
  chooser.setAttribute('aria-label', 'Choose adventure file');
  function button(label: string, action: () => void) {
    const control = document.createElement('button');
    control.type = 'button';
    control.textContent = label;
    control.addEventListener('click', action);
    return control;
  }

  let reviewed: string | null = null;
  let incoming = '';
  const save = button('Download adventure', () => {
    if (reviewed) download(reviewed, 'everhorn-adventure.json');
  });
  const close = button('Cancel', () => dialog.close());
  const confirm = button('Import adventure', () => {
    if (!incoming) return;
    const result = confirmAdventure(window.localStorage, incoming, reviewed);
    confirm.hidden = true;
    if (result === 'saved') {
      window.location.reload();
      return;
    }
    if (result === 'partial' || result === 'unverified') {
      status.textContent =
        result === 'partial'
          ? 'Adventure saved. Some settings could not be copied.'
          : 'Could not verify the save. Check Continue before trying again.';
      chooser.disabled = true;
      close.textContent = 'Reload game';
      dialog.addEventListener('close', () => window.location.reload());
      return;
    }
    status.textContent =
      result === 'changed'
        ? 'This adventure changed. Reopen Transfer adventure to review it again.'
        : 'Could not transfer. Check available storage and keep your file.';
  });
  confirm.hidden = true;
  dialog.append(title, hint, current, save);
  try {
    reviewed = snapshotAdventure(window.localStorage);
    hint.textContent = reviewed
      ? 'Download your adventure, then choose the file on the new site. Close other game tabs first.'
      : 'Choose the adventure file you downloaded from your other game. The original stays there.';
    current.textContent = reviewed ? `Saved here: ${describe(reviewed)}` : describe(null);
    save.hidden = !reviewed;
    const recovery = recoveryFile(window.localStorage);
    if (recovery) {
      const backup = button('Download previous adventure', () => {
        download(recovery, 'everhorn-previous.json');
      });
      dialog.append(backup);
    }
  } catch {
    save.hidden = true;
    chooser.disabled = true;
    status.textContent = 'Storage is unavailable or the adventure is unreadable or newer.';
  }
  chooser.addEventListener('change', async () => {
    incoming = '';
    confirm.hidden = true;
    status.textContent = '';
    const file = chooser.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      status.textContent = 'This file is too large. Choose an Everhorn adventure file.';
      return;
    }
    try {
      const content = await file.text();
      if (chooser.files?.[0] !== file || !dialog.open) return;
      const result = inspectAdventure(content);
      if (result.status !== 'valid') {
        status.textContent =
          result.status === 'unsupported-format'
            ? 'This file needs a different version of Everhorn.'
            : 'This file is not a valid Everhorn adventure.';
        return;
      }
      incoming = content;
      status.textContent = `From file: ${describe(content)} Settings will also transfer.`;
      if (reviewed) {
        status.textContent += ' Replacing keeps one recovery copy of the current adventure.';
        confirm.textContent = 'Replace this adventure';
      }
      confirm.hidden = false;
    } catch {
      status.textContent = 'Could not read this file.';
    }
  });
  dialog.append(chooser, status, confirm, close);
  dialog.addEventListener('close', () => dialog.remove());
  dialog.addEventListener('keydown', (event) => event.stopPropagation());
  (document.getElementById('game-shell') ?? document.body).append(dialog);
  dialog.showModal();
  return dialog;
}
