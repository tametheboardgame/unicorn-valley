import type Phaser from 'phaser';
import type { ItemId } from '../../content/contentTypes';
import { formatArcadeTicketBalance } from '../economy/ArcadeTicketBalance';
import type { StarlightArcadeService } from '../economy/StarlightArcadeService';
import { setInteractionModalActive } from '../interaction/InteractionModalState';
import { ArcadeShopView } from './ArcadeShopView';
import { keepsake } from './ArcadeShopArt';

export class StarlightPrizeCounter {
  private readonly view: ArcadeShopView;
  private feedback = '';
  private opened = false;
  private rotationCheck?: Phaser.Time.TimerEvent;
  private shelf = '';

  public constructor(
    private readonly scene: Phaser.Scene,
    private readonly arcade: StarlightArcadeService,
    private readonly onChange: () => void,
  ) {
    this.view = new ArcadeShopView(scene, 'starlight-prize');
  }

  public open(): void {
    if (this.opened) return;
    this.opened = true;
    setInteractionModalActive(this.scene, true);
    this.scene.input.keyboard?.on('keydown-ESC', this.close, this);
    this.feedback = '';
    this.view.open(() => this.render(this.feedback));
    this.rotationCheck = this.scene.time.addEvent({
      delay: 1000,
      repeat: -1,
      callback: () => {
        const currentShelf = this.arcade
          .stock()
          .map(({ id }) => id)
          .join(',');
        if (currentShelf !== this.shelf) this.render('A new day, a new prize line-up!');
      },
    });
  }

  public close(): void {
    if (!this.opened) return;
    this.opened = false;
    this.rotationCheck?.remove();
    this.rotationCheck = undefined;
    this.view.close();
    this.scene.input.keyboard?.off('keydown-ESC', this.close, this);
    setInteractionModalActive(this.scene, false);
  }

  private render(feedback: string) {
    this.feedback = feedback;
    const save = this.arcade.read();
    const ui = this.view;
    const { width: w, touch, unit, tall } = ui.layout;
    const { top, area, balance } = ui.panel('Today’s Prizes', '#6a3b80');
    balance.setText(save ? formatArcadeTicketBalance(save) : 'Ticket balance unavailable');
    const stock = this.arcade.stock();
    this.shelf = stock.map(({ id }) => id).join(',');
    const body = ui.graphics(2);
    const step = area / stock.length;
    const size = Math.min(step * 0.81, w * 0.16);
    const left = 64 + size;
    const narrow = w / unit < 570;
    const bw = narrow ? w - left - 72 : Math.min(w * 0.32, 289);
    const room = w - left - 67 - (narrow ? 0 : bw + 10);
    for (const [i, prize] of stock.entries()) {
      const y = top + step * (i + 0.5);
      const owned = (save?.inventory.itemQuantities[prize.id] ?? 0) > 0;
      body.fillStyle(0x191434, 0.89).fillRoundedRect(45, y - step / 2 + 6, w - 90, step - 12, 23);
      const tint = [0x8be8d7, 0x98dfff, 0xf9aaff, 0xffdb83][i];
      body.lineStyle(2, tint, 0.85).strokeRoundedRect(45, y - step / 2 + 6, w - 90, step - 12, 23);
      ui.icon('motif-' + i, 56 + size / 2, y, size, (c) => keepsake(c, prize.name));
      const nameY = y - (narrow ? step * 0.3 : Math.min(step * 0.14, 20));
      ui.fitLabel(ui.text(left, nameY, prize.name, tall ? 30 : 31).setOrigin(0, 0.5), room);
      ui.text(left, nameY + Math.min(42, step * 0.32), prize.tier, 21)
        .setOrigin(0, 0.5)
        .setColor('#' + tint.toString(16));
      const button = ui.button(
        narrow ? left + bw / 2 : w - 63 - bw / 2,
        narrow ? y + step * 0.17 : y,
        bw,
        Math.max(58, touch),
        owned ? 'In your Bag' : `Redeem for ${prize.tickets.toLocaleString('en-GB')}`,
        'redeem:' + prize.id,
        () => this.redeem(prize.id, prize.name),
        !owned && !!save,
      );
      if (owned || !save) button.hitTarget.disableInteractive();
    }
    ui.footer(feedback || 'The prize shelf changes every day.', () => this.close());
  }

  private redeem(id: ItemId, name: string): void {
    const result = this.arcade.redeem(id);
    if (result === 'redeemed') this.onChange();
    this.render(
      {
        redeemed: `${name} added to your Bag.`,
        owned: 'You already have this keepsake.',
        insufficient: 'Play the arcade games to earn more tickets.',
        'off-shelf': 'The shelf has changed. Choose a prize from today’s line-up.',
        retry: 'The prize could not be saved. Please try again.',
      }[result],
    );
  }
}
