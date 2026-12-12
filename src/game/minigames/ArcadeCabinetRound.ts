import {
  ARCADE_ROUND_PRICE,
  getArcadeCabinet,
  StarlightArcadeService,
} from '../economy/StarlightArcadeService';
import { getBrowserSaveService } from '../save/browserSaveService';
import type { MiniGameSession } from './MiniGameSession';

export class ArcadeCabinetRound {
  private readonly arcade: StarlightArcadeService | null;
  private receipt: number | null = null;

  public constructor(private readonly session: MiniGameSession) {
    this.arcade = getArcadeCabinet(session)
      ? new StarlightArcadeService(getBrowserSaveService())
      : null;
  }

  public get isPaid(): boolean {
    return this.arcade !== null;
  }

  public get entry() {
    const entry = this.arcade?.getEntry(this.session);
    return {
      label: entry?.resume ? 'Resume round' : `Start · ${ARCADE_ROUND_PRICE} sparkle`,
      balance: entry ? `Your sparkles: ${entry.balance}` : 'Sparkle balance unavailable',
    };
  }

  public start(): string | null {
    if (!this.arcade) return null;
    const result = this.arcade.start(this.session);
    if (result === 'insufficient') return 'You need 1 sparkle to play.';
    if (result === 'retry') return 'Could not save your round. Try again.';
    this.receipt = result;
    return null;
  }

  public settle(score: number): boolean {
    if (!this.arcade) return true;
    return (
      this.receipt !== null && this.arcade.award(this.session, this.receipt, score) !== 'retry'
    );
  }
}
