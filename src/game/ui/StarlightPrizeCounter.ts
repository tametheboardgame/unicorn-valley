import type Phaser from 'phaser';
import type { ItemId } from '../../content/contentTypes';
import { itemRegistry } from '../../content/registries';
import {
  STARLIGHT_VENDING_STOCK,
  type StarlightVendingMachine,
} from '../../content/starlightArcadeVending';
import { formatArcadeTicketBalance } from '../economy/ArcadeTicketBalance';
import { ShopPurchaseTapGuard } from '../economy/ShopPurchaseTapGuard';
import type { StarlightArcadeService } from '../economy/StarlightArcadeService';
import { setInteractionModalActive } from '../interaction/InteractionModalState';
import { createConfirmationButton, createConfirmationPanel } from './ConfirmationModalStyle';
import { createUiText } from './UiPrimitives';

const DEPTH = 20_500;

export class StarlightPrizeCounter {
  private readonly objects: Phaser.GameObjects.GameObject[] = [];
  private opened = false;
  private rotationCheck?: Phaser.Time.TimerEvent;
  private shelf = '';
  private vending?: { id: StarlightVendingMachine; title: string };
  private readonly taps = new ShopPurchaseTapGuard();

  public constructor(
    private readonly scene: Phaser.Scene,
    private readonly arcade: StarlightArcadeService,
    private readonly onChange: () => void,
  ) {}

  public open(vending?: { id: StarlightVendingMachine; title: string }): void {
    if (this.opened) return;
    this.opened = true;
    this.vending = vending;
    this.taps.reset();
    setInteractionModalActive(this.scene, true);
    this.scene.input.keyboard?.on('keydown-ESC', this.close, this);
    this.render('');
    if (this.vending) return;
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
    this.vending = undefined;
    this.rotationCheck?.remove();
    this.rotationCheck = undefined;
    this.clear();
    this.scene.input.keyboard?.off('keydown-ESC', this.close, this);
    setInteractionModalActive(this.scene, false);
  }

  private clear(): void {
    for (const object of this.objects.splice(0)) object.destroy();
  }

  private render(feedback: string): void {
    this.clear();
    const save = this.arcade.read();
    this.objects.push(
      this.scene.add
        .rectangle(640, 360, 1280, 720, 0x2d213f, 0.75)
        .setScrollFactor(0)
        .setDepth(DEPTH - 1)
        .setInteractive(),
      ...createConfirmationPanel(this.scene, {
        name: 'starlight-prize-panel',
        x: 640,
        y: 360,
        width: 930,
        height: 576,
        depth: DEPTH,
      }),
    );
    this.text(640, 120, this.vending?.title ?? 'Today’s Prizes', 38, 'starlight-prize-title');
    this.text(
      640,
      168,
      save ? formatArcadeTicketBalance(save) : 'Ticket balance unavailable',
      23,
      'starlight-prize-balance',
    );

    if (this.vending) {
      const machine = this.vending.id;
      for (const [index, stock] of STARLIGHT_VENDING_STOCK[machine].entries()) {
        const item = itemRegistry.get(stock.id);
        const y = 260 + index * 104;
        this.text(237, y, item.icon ?? '', 29);
        this.text(282, y - 13, item.name, 25).setOrigin(0, 0.5);
        this.text(
          282,
          y + 16,
          `${save?.inventory.itemQuantities[stock.id] ?? 0} in your Bag`,
          17,
        ).setOrigin(0, 0.5);
        this.objects.push(
          ...this.button(
            876,
            y,
            `Buy for ${stock.tickets} tickets`,
            `starlight-vending-buy:${stock.id}`,
            () => this.buy(machine, stock.id, item.name),
            !save,
          ).objects,
        );
      }
    } else {
      const stock = this.arcade.stock();
      this.shelf = stock.map(({ id }) => id).join(',');
      for (const [index, prize] of stock.entries()) {
        const y = 237 + index * 78;
        const owned = (save?.inventory.itemQuantities[prize.id] ?? 0) > 0;
        this.text(237, y, prize.icon, 29);
        this.text(282, y - 13, prize.name, 25).setOrigin(0, 0.5);
        this.text(282, y + 16, prize.tier, 17).setOrigin(0, 0.5);
        const button = this.button(
          876,
          y,
          owned ? 'In your Bag' : `Redeem for ${prize.tickets.toLocaleString('en-GB')}`,
          `starlight-prize-redeem:${prize.id}`,
          () => this.redeem(prize.id, prize.name),
          owned || !save,
        );
        this.objects.push(...button.objects);
      }
    }
    this.text(
      640,
      543,
      feedback ||
        (this.vending
          ? 'Pay with arcade tickets. Your treat goes in your Bag.'
          : 'The prize shelf changes every day.'),
      20,
      'starlight-prize-feedback',
    );
    this.objects.push(
      ...this.button(640, 599, 'Back to Arcade', 'starlight-prize-close', () => this.close())
        .objects,
    );
  }

  private buy(machine: StarlightVendingMachine, id: ItemId, name: string): void {
    if (!this.taps.tryBegin(id, this.scene.time.now)) return;
    const result = this.arcade.buyVending(machine, id);
    if (result === 'purchased') this.onChange();
    this.render(
      {
        purchased: `${name} added to your Bag.`,
        insufficient: 'You need more arcade tickets for this treat.',
        'off-shelf': 'Choose a treat from this machine.',
        retry: 'The purchase could not be saved. Please try again.',
      }[result],
    );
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

  private text(
    x: number,
    y: number,
    value: string,
    size: number,
    name = '',
  ): Phaser.GameObjects.Text {
    const text = createUiText(this.scene, x, y, value, {
      color: '#533c65',
      fontSize: `${size}px`,
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH + 3)
      .setName(name);
    this.objects.push(text);
    return text;
  }

  private button(
    x: number,
    y: number,
    label: string,
    name: string,
    onActivate: () => void,
    disabled = false,
  ) {
    const button = createConfirmationButton(this.scene, {
      x,
      y,
      width: 236,
      height: 57,
      label,
      name,
      depth: DEPTH + 4,
      onActivate,
      variant: disabled ? 'secondary' : 'primary',
    });
    if (disabled) button.hitTarget.disableInteractive();
    return button;
  }
}
