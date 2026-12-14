import { SceneLifecycleScope } from '../scenes/SceneLifecycleScope';

/**
 * Move the existing controls into a native modal. A shadow host needs a slot.
 * Native close returns to the caller. Forced shutdown disposes synchronously,
 * without asking a departing scene to navigate again on the queued close event.
 */
export function showGameDialog(
  dialog: HTMLDialogElement,
  onExit: () => void,
  host: HTMLElement = dialog,
) {
  const controls = document.querySelector<HTMLElement>('.global-game-controls');
  const previous = document.activeElement;
  try {
    dialog.showModal();
  } catch (error) {
    dialog.remove();
    if (!(error instanceof DOMException)) throw error;
    // Let Phaser finish launching and pausing the caller before resuming it.
    queueMicrotask(onExit);
    return null;
  }

  const scope = new SceneLifecycleScope();
  const closed = () => {
    scope.close();
    onExit();
  };
  scope.own(() => {
    dialog.remove();
    if (
      previous instanceof HTMLElement &&
      previous.isConnected &&
      document.activeElement === document.body
    )
      previous.focus({ preventScroll: true });
  });
  if (controls) {
    const anchor = document.createComment('game controls');
    const position = controls.style.position;
    controls.before(anchor);
    controls.style.position = 'fixed';
    host.append(controls);
    scope.own(() => {
      controls.style.position = position;
      anchor.replaceWith(controls);
    });
  }
  dialog.addEventListener('close', closed);
  scope.own(() => {
    dialog.removeEventListener('close', closed);
    dialog.close();
  });
  return { controls, scope };
}
