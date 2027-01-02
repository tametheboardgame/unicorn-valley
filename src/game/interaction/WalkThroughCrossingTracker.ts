/** Per scene, per physical threshold: initial occupancy (including Continue or unlock)
 * is not a crossing. Suppressed frames still update occupancy; reopening a modal
 * cannot turn standing on a threshold into a deferred transition.
 */
export class WalkThroughCrossingTracker {
  private previous = new Map<string, boolean>();

  public observe(
    targets: readonly { id: string; inside: boolean }[],
    allowActivation: boolean,
  ): ReadonlySet<string> {
    const crossed = new Set<string>();
    const next = new Map<string, boolean>();
    for (const { id, inside } of targets) {
      if (inside && allowActivation && this.previous.get(id) === false) crossed.add(id);
      next.set(id, inside);
    }
    this.previous = next;
    return crossed;
  }
}
