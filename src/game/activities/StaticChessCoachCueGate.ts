/** Session-local speech delivery guard for explicitly triggered authored chess
 * coaching. It never derives state from saved completion records or rendering. */
export type StaticChessCoachEvent = 'intro' | 'notice' | 'question' | 'nudge' | 'show' | 'success';
export const STATIC_CHESS_HINT_EVENTS = ['notice', 'question', 'nudge', 'show'] as const;

export class StaticChessCoachCueGate {
  private current: string | null = null;
  private readonly sent = new Set<StaticChessCoachEvent>();

  public enter(challenge: string): void {
    this.current = challenge;
    this.sent.clear();
  }

  public close(): void {
    this.current = null;
    this.sent.clear();
  }

  /** An explicit reset starts a fresh attempt; intro is still a visual label. */
  public resetAttempt(): void {
    this.sent.clear();
    this.sent.add('intro');
  }

  public accept(challenge: string, event: StaticChessCoachEvent): boolean {
    if (this.current !== challenge || this.sent.has(event)) return false;
    this.sent.add(event);
    return true;
  }
}
