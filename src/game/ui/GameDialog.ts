/**
 * Native modals make the rest of the document inert. Move the live controls,
 * preserving their audio and fullscreen bindings. A shadow host needs a slot.
 * Register before the caller's close handler so returning scenes see the HUD.
 */
export function showGameDialog(dialog: HTMLDialogElement, host: HTMLElement = dialog) {
  const controls = document.querySelector<HTMLElement>('.global-game-controls');
  dialog.showModal();
  if (!controls) return null;
  const anchor = document.createComment('game controls');
  const position = controls.style.position;
  controls.before(anchor);
  controls.style.position = 'fixed';
  host.append(controls);
  dialog.addEventListener(
    'close',
    () => {
      controls.style.position = position;
      anchor.replaceWith(controls);
    },
    { once: true },
  );
  return controls;
}
