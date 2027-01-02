import { formatShimmers } from '../economy/formatShimmers';
import type Phaser from 'phaser';
import {
  UNICART_ACCESSORIES,
  UNICART_PAINTS,
  VICTORY_CAFE_STOCK,
} from '../../content/championshipVillageShops';
import { itemRegistry } from '../../content/registries';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import {
  ChampionshipVillageShopService,
  getChampionUnicartStyle,
  getEquippedUnicart,
  ownsUnicartOption,
  type UnicartSlot,
  type UnicartStyle,
} from '../economy/ChampionshipVillageShopService';
import { getShimmerBalanceFromSave } from '../economy/ShimmerEconomyService';
import { ShopPurchaseTapGuard } from '../economy/ShopPurchaseTapGuard';
import { setInteractionModalActive } from '../interaction/InteractionModalState';
import type { SaveService } from '../save/SaveService';
import type { SaveGame } from '../save/saveSchema';
import { drawDisplayKart } from '../world/GrandFinalRoomArt';
import { createConfirmationButton, createConfirmationPanel } from './ConfirmationModalStyle';
import { createUiText } from './UiPrimitives';

type Shop = 'cafe' | 'showroom';
const DEPTH = 20_500;

export class ChampionshipVillageShopPanel {
  private readonly objects: Phaser.GameObjects.GameObject[] = [];
  private readonly taps = new ShopPurchaseTapGuard();
  private readonly shop: ChampionshipVillageShopService;
  private openShop: Shop | null = null;
  private feedback = '';

  public constructor(
    private readonly scene: Phaser.Scene,
    private readonly saves: SaveService,
    private readonly updateKart: (style: UnicartStyle) => void,
  ) {
    this.shop = new ChampionshipVillageShopService(saves);
  }

  public open(shop: Shop): void {
    if (this.openShop) return;
    const loaded = this.saves.loadWithResult({ repairStorage: false });
    if (
      loaded.status !== 'loaded' ||
      (shop === 'showroom' && !getChampionUnicartStyle(loaded.save))
    )
      return;
    this.openShop = shop;
    this.feedback = '';
    this.taps.reset();
    setInteractionModalActive(this.scene, true);
    this.scene.input.keyboard?.on('keydown-ESC', this.close, this);
    this.render(loaded.save);
  }

  public close(): void {
    if (!this.openShop) return;
    this.openShop = null;
    this.clear();
    this.scene.input.keyboard?.off('keydown-ESC', this.close, this);
    setInteractionModalActive(this.scene, false);
  }

  private clear(): void {
    for (const object of this.objects.splice(0)) object.destroy();
  }

  private render(save: SaveGame): void {
    this.clear();
    const centre = GAME_WIDTH / 2;
    this.objects.push(
      this.scene.add
        .rectangle(centre, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x251b36, 0.72)
        .setScrollFactor(0)
        .setDepth(DEPTH - 1)
        .setInteractive(),
      ...createConfirmationPanel(this.scene, {
        name: 'championship-shop-panel',
        x: centre,
        y: 360,
        width: 1050,
        height: 584,
        depth: DEPTH,
      }),
    );
    this.text(
      centre,
      107,
      this.openShop === 'cafe' ? 'Cardamom’s treats' : 'Customise your Unicart',
      36,
      'championship-shop-title',
    );
    this.text(
      centre,
      155,
      `${formatShimmers(getShimmerBalanceFromSave(save))}`,
      21,
      'championship-shop-balance',
    );

    const style = getChampionUnicartStyle(save);
    if (this.openShop === 'cafe') this.renderCafe(save);
    else if (style) this.renderShowroom(save, style);

    this.text(centre, 560, this.feedback, 22, 'championship-shop-feedback');
    this.button(centre, 608, 'Close', 'championship-shop-close', () => this.close(), 170);
  }

  private renderCafe(save: SaveGame): void {
    for (const [index, stock] of VICTORY_CAFE_STOCK.entries()) {
      const item = itemRegistry.get(stock.itemId);
      const y = 238 + index * 104;
      this.text(230, y, item.icon ?? '', 34);
      this.text(310, y - 13, item.name, 28).setOrigin(0, 0.5);
      this.text(
        310,
        y + 23,
        `${save.inventory.itemQuantities[item.id] ?? 0} in your Bag`,
        18,
      ).setOrigin(0, 0.5);
      this.button(
        928,
        y,
        `Buy for ${formatShimmers(stock.price)}`,
        `victory-cafe-buy:${item.id}`,
        () => {
          if (!this.taps.tryBegin(item.id, this.scene.time.now)) return;
          this.refresh(this.shop.buyTreat(item.id), `${item.name} added to your Bag.`, stock.price);
        },
      );
    }
  }

  private renderShowroom(save: SaveGame, style: UnicartStyle): void {
    const kart = this.scene.add
      .graphics({ x: GAME_WIDTH / 2, y: 243 })
      .setName('championship-shop-kart')
      .setScrollFactor(0)
      .setDepth(DEPTH + 3)
      .setScale(1.35);
    drawDisplayKart(kart, style);
    this.objects.push(kart);
    const equipped = getEquippedUnicart(save);
    for (const [slot, left, options, heading] of [
      ['paint', 155, UNICART_PAINTS, 'Paint jobs'],
      ['accessory', 660, UNICART_ACCESSORIES, 'Accessories'],
    ] as const) {
      this.text(left + 225, 327, heading, 25);
      options.forEach((option, index) => {
        const y = 378 + index * 66;
        this.text(left + 39, y, option.name, 19).setOrigin(0, 0.5);
        const swatch = this.scene.add
          .circle(left + 18, y, 10, option.colour)
          .setStrokeStyle(2, 0x614e77)
          .setScrollFactor(0)
          .setDepth(DEPTH + 3);
        this.objects.push(swatch);
        const fitted = equipped[slot].id === option.id;
        const owned = ownsUnicartOption(save, option);
        const action = fitted
          ? 'Fitted'
          : owned
            ? 'Fit for free'
            : `Buy for ${formatShimmers(option.price)}`;
        this.button(
          left + 341,
          y,
          action,
          `unicart-${slot}:${option.id}`,
          () => {
            this.fit(slot, option.id, option.name, option.price);
          },
          207,
          fitted,
        );
      });
    }
  }

  private fit(slot: UnicartSlot, id: string, name: string, price: number): void {
    this.refresh(this.shop.fitUnicartOption(slot, id), `${name} fitted to your Unicart.`, price);
  }

  private refresh(
    result: ReturnType<ChampionshipVillageShopService['buyTreat']>,
    success: string,
    price: number,
  ): void {
    const loaded = this.saves.loadWithResult({ repairStorage: false });
    if (loaded.status !== 'loaded') {
      this.feedback = 'The shop could not save. Please try again.';
      const feedback = this.scene.children.getByName(
        'championship-shop-feedback',
      ) as Phaser.GameObjects.Text | null;
      feedback?.setText(this.feedback);
      return;
    }
    const { save } = loaded;
    this.feedback =
      result === 'purchased' || result === 'fitted'
        ? success
        : result === 'insufficient'
          ? `You need ${formatShimmers(Math.max(0, price - getShimmerBalanceFromSave(save)), 'more')}.`
          : result === 'locked'
            ? 'Win the Grand Final to customise your Unicart.'
            : result === 'already-fitted'
              ? 'That style is already fitted.'
              : 'The shop could not save. Please try again.';
    const style = getChampionUnicartStyle(save);
    if (this.openShop === 'showroom' && style) this.updateKart(style);
    this.render(save);
  }

  private text(
    x: number,
    y: number,
    value: string,
    size: number,
    name = '',
  ): Phaser.GameObjects.Text {
    const text = createUiText(this.scene, x, y, value, {
      fontSize: `${size}px`,
      fontStyle: 'bold',
      color: '#483557',
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH + 4)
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
    width = 243,
    disabled = false,
  ): void {
    const button = createConfirmationButton(this.scene, {
      name,
      x,
      y,
      label,
      width,
      height: 52,
      depth: DEPTH + 5,
      variant: disabled || name === 'championship-shop-close' ? 'secondary' : 'primary',
      onActivate,
    });
    if (disabled) button.hitTarget.disableInteractive();
    this.objects.push(...button.objects);
  }
}
