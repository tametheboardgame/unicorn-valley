/** Browser-independent owner of the committed physical transition lock.
 * One game may be loading a destination while its source shuts down; both
 * scenes share the same game lock. No Phaser runtime or DOM imports here.
 */
const activeTransitions = new WeakSet<object>();

export function tryBeginWorldDoorTransition(game: object): boolean {
  if (activeTransitions.has(game)) return false;
  activeTransitions.add(game);
  return true;
}

export function isWorldDoorTransitionActive(scene: { game: object }): boolean {
  return activeTransitions.has(scene.game);
}

export function endWorldDoorTransition(game: object): void {
  activeTransitions.delete(game);
}
