export { PointerTouchInputAdapter } from '../runtime/StartupSharedRuntime';

export function preventPhaserPointerInput(element: HTMLElement): void {
  // Phaser also listens on the window for presses outside its canvas.
  const stopPress = (event: Event) => event.stopPropagation();
  element.addEventListener('mousedown', stopPress);
  element.addEventListener('touchstart', stopPress);
}
