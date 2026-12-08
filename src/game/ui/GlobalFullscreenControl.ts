import { preventPhaserPointerInput } from '../input/PointerTouchInputAdapter';

/** Keep the entire game document, including body-mounted touch controls, in fullscreen. */
export function installGlobalFullscreenControl(): (() => void) | undefined {
  const button = document.querySelector<HTMLButtonElement>('.global-fullscreen-button');
  const root = document.documentElement;
  if (
    !button ||
    !document.fullscreenEnabled ||
    typeof root.requestFullscreen !== 'function' ||
    typeof document.exitFullscreen !== 'function'
  ) {
    return;
  }

  preventPhaserPointerInput(button);
  const isolateActivationKey = (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
  };
  button.addEventListener('keydown', isolateActivationKey);
  button.addEventListener('keyup', isolateActivationKey);

  const refresh = () => {
    const active = document.fullscreenElement !== null;
    button.setAttribute('aria-pressed', String(active));
    button.title = active ? 'Exit fullscreen' : 'Enter fullscreen';
  };

  let toggling = false;
  button.addEventListener('click', async (event) => {
    if (event.detail > 0) button.blur();
    if (toggling) return;
    toggling = true;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await root.requestFullscreen();
      }
    } catch {
      // A browser or embedding policy may decline the request; retain actual state.
    } finally {
      toggling = false;
      refresh();
    }
  });

  document.addEventListener('fullscreenchange', refresh);
  refresh();
  button.hidden = false;

  return () => {
    document.removeEventListener('fullscreenchange', refresh);
    button.remove();
  };
}
