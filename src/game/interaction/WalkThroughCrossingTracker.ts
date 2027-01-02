/** Per scene, per physical threshold: initial occupancy (including Continue or unlock)
 * is not a crossing. After a lateral crossing, a deliberate matching movement can
 * still enter while physically inside. Suppression disarms until outside again.
 */
export class WalkThroughCrossingTracker {
  private armed = new Map<string, boolean>();

  public observe(
    targets: readonly { id: string; inside: boolean; directed?: boolean }[],
    allowActivation: boolean,
  ): ReadonlySet<string> {
    const crossed = new Set<string>();
    const next = new Map<string, boolean>();
    for (const { id, inside, directed = true } of targets) {
      if (!inside) {
        next.set(id, true);
        continue;
      }
      const armed = this.armed.get(id) === true && allowActivation;
      if (armed && directed) crossed.add(id);
      next.set(id, armed && !directed);
    }
    this.armed = next;
    return crossed;
  }
}
