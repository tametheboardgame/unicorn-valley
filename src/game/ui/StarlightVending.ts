import type Phaser from 'phaser';
import { itemRegistry } from '../../content/registries';
import {
  STARLIGHT_VENDING_STOCK,
  type StarlightVendingMachine,
} from '../../content/starlightArcadeVendingStock';
import { playActivitySfx } from '../audio/ActivityAudio';
import { formatArcadeTicketBalance } from '../economy/ArcadeTicketBalance';
import {
  getStarlightArcadeProgress,
  type StarlightArcadeService,
} from '../economy/StarlightArcadeService';
import { setInteractionModalActive } from '../interaction/InteractionModalState';
import { treat } from './ArcadeShopArt';
import { ArcadeShopView } from './ArcadeShopView';

const JAM_CHANCE = 0.1;
const OUTAGE_MS = 15_000;

const START_MESSAGE = 'Enter a two-digit number and press OK.';
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', 'OK'];

type Stock = (typeof STARLIGHT_VENDING_STOCK)[StarlightVendingMachine][number];

interface Slot {
  stock: Stock;
  x: number;
  y: number;
  icon: Phaser.GameObjects.Image;
}

interface Machine {
  id: StarlightVendingMachine;
  title: string;
  colour: number;
}

export class StarlightVending {
  private readonly view: ArcadeShopView;
  private selection!: Phaser.GameObjects.Graphics;
  private slotWidth = 0;
  private slotHeight = 0;
  private hatch = 0;
  private reflow = false;
  private readonly jams = new Map<StarlightVendingMachine, { code: string; until: number }>();
  private machine?: Machine;
  private slots: Slot[] = [];
  private readonly handledKeys = new WeakSet<KeyboardEvent>();
  private code = '';
  private motion?: Phaser.Tweens.Tween;
  private repair?: Phaser.Time.TimerEvent;
  private animation!: Phaser.GameObjects.Graphics;
  private parcel!: Phaser.GameObjects.Image;
  private display!: Phaser.GameObjects.Text;
  private balance!: Phaser.GameObjects.Text;
  private feedback!: Phaser.GameObjects.Text;

  public constructor(
    private readonly scene: Phaser.Scene,
    private readonly arcade: StarlightArcadeService,
    private readonly onChange: () => void,
  ) {
    this.view = new ArcadeShopView(scene, 'starlight-vending');
  }

  public open(machine: Machine): void {
    if (this.machine) return;
    this.machine = machine;
    this.code = '';
    setInteractionModalActive(this.scene, true);
    this.scene.input.keyboard?.on('keydown', this.onKeyDown, this);
    this.view.open(() => this.render());
  }

  private render() {
    if (!this.machine) return;
    // The single live dispense owns the payment callback. Finish it before replacing its sprite.
    if (this.motion) {
      this.reflow = true;
      return;
    }
    this.reflow = false;
    this.repair?.remove();
    this.repair = undefined;
    const ui = this.view;
    const { width: w, tall, touch } = ui.layout;
    const machine = this.machine;
    const tone = machine.id === 'pier-fizz' ? '#156579' : '#87386e';
    const { top, area, balance } = ui.panel(machine.title, tone);
    this.balance = balance;
    const body = ui.graphics(2);
    const width = w - 90;
    const keyW = tall ? width : width * 0.314;
    const shelfW = tall ? width : width - keyW - 17;
    const shelfH = tall ? area - Math.max(area * 0.36, 4 * (touch + 9) + 66) : area;
    const keyX = tall ? w / 2 : w - 45 - keyW / 2;
    const keyY = tall ? top + shelfH + 10 : top;
    const keyH = tall ? area - shelfH - 10 : area;
    const tray = Math.min(76, shelfH * 0.147);
    this.hatch = top + shelfH - tray / 2;
    body.fillStyle(0x170f31).fillRoundedRect(45, top + shelfH - tray + 3, shelfW, tray - 6, 16);
    body
      .lineStyle(2, 0x926ab1)
      .strokeRoundedRect(45, top + shelfH - tray + 3, shelfW, tray - 6, 16);
    this.view
      .text(45 + shelfW / 2, this.hatch, 'Collection tray', Math.min(21, tray * 0.32))
      .setColor('#cdaddb');
    this.slotWidth = shelfW / 2;
    this.slotHeight = (shelfH - tray) / 3;
    this.slots = STARLIGHT_VENDING_STOCK[machine.id].map((stock, i) =>
      this.drawSlot(
        body,
        stock,
        45 + ((i % 2) + 0.5) * this.slotWidth,
        top + (Math.floor(i / 2) + 0.5) * this.slotHeight,
      ),
    );
    this.selection = ui.graphics(4);
    const displayH = Math.min(keyH * 0.2, 72);
    body
      .fillStyle(0x0b2031)
      .fillRoundedRect(keyX - keyW / 2 + 6, keyY + 3, keyW - 12, displayH - 6, 14);
    body
      .lineStyle(2, 0x6bd2ca)
      .strokeRoundedRect(keyX - keyW / 2 + 6, keyY + 3, keyW - 12, displayH - 6, 14);
    this.display = ui.text(
      keyX,
      keyY + displayH / 2,
      '',
      Math.min(34, displayH * 0.57),
      'starlight-vending-display',
    );
    const step = (keyH - displayH) / 4;
    KEYS.forEach((key, index) => {
      const button = ui.button(
        keyX + (((index % 3) - 1) * keyW) / 3,
        keyY + displayH + (Math.floor(index / 3) + 0.5) * step,
        keyW / 3 - 12,
        step - 9,
        key,
        'key-' + key.toLowerCase(),
        () => this.useKey(key),
        key === 'OK',
      );
      if (key === 'OK') button.hitTarget.setData('activity-owned-audio', true);
    });
    this.animation = ui.graphics(4, 'starlight-vending-coil');
    this.parcel = ui
      .image(0, 0, this.slots[0].icon.texture.key)
      .setName('starlight-vending-parcel')
      .setDepth(this.animation.depth + 1)
      .setVisible(false);
    this.feedback = ui.footer(START_MESSAGE, () => this.close());
    this.refreshBalance();
    this.refreshDisplay();
  }

  public close(): void {
    if (!this.machine) return;
    this.machine = undefined;
    this.motion?.stop();
    this.motion = undefined;
    this.repair?.remove();
    this.repair = undefined;
    this.scene.input.keyboard?.off('keydown', this.onKeyDown, this);
    this.view.close();
    this.slots = [];
    setInteractionModalActive(this.scene, false);
  }

  private onKeyDown(event: KeyboardEvent): void {
    // Phaser can revisit queued events before the next frame. Count each physical
    // press once while still allowing two distinct presses of the same digit.
    if (this.handledKeys.has(event)) return;
    this.handledKeys.add(event);
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Escape') this.close();
    else if (/^\d$/.test(event.key)) this.useKey(event.key);
    else if (event.key === 'Enter' || event.key === 'Backspace') {
      event.preventDefault();
      this.useKey(event.key === 'Enter' ? 'OK' : 'Clear');
    }
  }

  private useKey(key: string): void {
    const machine = this.machine;
    if (!machine || this.motion || this.jams.has(machine.id)) return;
    if (key !== 'OK') {
      if (key === 'Clear') this.code = '';
      else if (this.code.length < 2) this.code += key;
      this.parcel.setVisible(false);
      this.view.fitLabel(this.feedback.setText(START_MESSAGE), this.view.layout.width - 30);
      this.refreshDisplay();
      return;
    }

    const slot = this.slots.find(({ stock }) => stock.code === this.code);
    this.code = '';
    this.refreshDisplay();
    if (!slot) {
      this.feedback.setText('Choose one of the numbers on the shelves.');
      return;
    }
    const save = this.arcade.read();
    if (!save || getStarlightArcadeProgress(save).tickets < slot.stock.tickets) {
      this.feedback.setText(
        save ? 'You need more arcade tickets for this treat.' : 'Ticket balance unavailable.',
      );
      return;
    }
    this.dispense(machine.id, slot);
  }

  private dispense(machine: StarlightVendingMachine, slot: Slot): void {
    const item = itemRegistry.get(slot.stock.id);
    const jammed = Math.random() < JAM_CHANCE;
    playActivitySfx('mechanical-spin');
    this.feedback.setText('Dispensing…');
    this.display.setText(slot.stock.code);
    slot.icon.setVisible(false);
    this.parcel
      .setTexture(slot.icon.texture.key)
      .setScale(slot.icon.scaleX)
      .setPosition(slot.x, slot.y)
      .setAngle(0)
      .setVisible(true);
    this.motion = this.scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: jammed ? 960 : 1280,
      onUpdate: (tween) => {
        const time = tween.getValue() ?? 0;
        const turn = Math.min(1, time / 0.58);
        this.drawCoil(this.animation.clear(), slot.x, slot.y, turn * 3);
        if (jammed) {
          this.parcel.setPosition(slot.x + turn * 13 + Math.sin(time * 42) * 3, slot.y + turn * 9);
          this.parcel.setAngle(turn * 24);
        } else {
          const fall = Math.max(0, (time - 0.49) / 0.51);
          this.parcel
            .setPosition(slot.x + 12 * turn, slot.y + (this.hatch - slot.y) * fall ** 2)
            .setAngle(320 * fall);
        }
      },
      onComplete: () => {
        this.motion = undefined;
        this.animation.clear();
        if (jammed) {
          this.jams.set(machine, { code: slot.stock.code, until: this.scene.time.now + OUTAGE_MS });
          if (this.reflow) this.render();
          else this.refreshDisplay();
          return;
        }
        slot.icon.setVisible(true);
        this.refreshDisplay();
        const result = this.arcade.buyVending(machine, slot.stock.id);
        if (result === 'purchased') {
          playActivitySfx('activity-success');
          this.parcel.setAngle(0);
          this.onChange();
          this.refreshBalance();
        } else {
          this.parcel.setVisible(false);
        }
        if (this.reflow) this.render();
        this.feedback.setText(
          {
            purchased: `${item.name} added to your Bag. Spent ${slot.stock.tickets} tickets.`,
            insufficient: 'You need more arcade tickets for this treat.',
            'off-shelf': 'Choose a treat from this machine.',
            retry: 'The purchase could not be saved. Please try again.',
          }[result],
        );
        this.view.fitLabel(this.feedback, this.view.layout.width - 30);
      },
    });
  }

  private refreshDisplay(): void {
    if (!this.machine) return;
    const id = this.machine.id;
    const jam = this.jams.get(id);
    this.selection.clear();
    const slot = this.slots.find((s) => s.stock.code === this.code);
    if (slot)
      this.selection
        .lineStyle(5, 0xffdf85)
        .strokeRoundedRect(
          slot.x - this.slotWidth / 2 + 5,
          slot.y - this.slotHeight / 2 + 5,
          this.slotWidth - 10,
          this.slotHeight - 10,
          17,
        );
    const remaining = jam ? jam.until - this.scene.time.now : 0;
    if (jam && remaining > 0) {
      this.display.setText('OUT OF SERVICE').setColor('#ffc397');
      this.view.fitLabel(
        this.display,
        this.view.layout.width * (this.view.layout.tall ? 0.7 : 0.24),
      );
      this.feedback.setText('It got stuck! No tickets spent. Try again in a moment.');
      this.view.fitLabel(this.feedback, this.view.layout.width - 30);
      const slot = this.slots.find(({ stock }) => stock.code === jam.code);
      if (slot) {
        slot.icon.setVisible(false);
        this.parcel
          .setTexture(slot.icon.texture.key)
          .setScale(slot.icon.scaleX)
          .setPosition(slot.x + 13, slot.y)
          .setAngle(24)
          .setVisible(true);
      }
      this.repair = this.scene.time.delayedCall(remaining, () => {
        this.repair = undefined;
        this.jams.delete(id);
        slot?.icon.setVisible(true);
        this.parcel.setVisible(false);
        this.feedback.setText('Back in service. Enter a number to try again.');
        this.refreshDisplay();
      });
      return;
    }
    this.jams.delete(id);
    this.display.setScale(1).setText(this.code.padEnd(2, '–')).setColor('#b2edd4');
  }

  private refreshBalance(): void {
    const save = this.arcade.read();
    this.balance.setText(save ? formatArcadeTicketBalance(save) : 'Ticket balance unavailable');
  }

  private drawSlot(body: Phaser.GameObjects.Graphics, stock: Stock, x: number, y: number): Slot {
    const item = itemRegistry.get(stock.id);
    const w = this.slotWidth,
      h = this.slotHeight,
      ui = this.view;
    const size = Math.min(h * 0.75, w * 0.33);
    body.fillStyle(0x191939).fillRoundedRect(x - w / 2 + 5, y - h / 2 + 5, w - 10, h - 10, 17);
    body.fillStyle(0x3a315b).fillRoundedRect(x - w / 2 + 10, y - h / 2 + 10, w - 20, h * 0.6, 13);
    body.fillStyle(0xa2fbfb, 0.82).fillRoundedRect(x - w / 2 + 16, y + h * 0.14, w - 32, 3, 2);
    const tag = Math.min(54, w * 0.19);
    const tagY = y - h * 0.2;
    body.fillStyle(0xffda8b).fillRoundedRect(x - w / 2 + 16, tagY - 16, tag, 32, 9);
    const icon = ui.icon(stock.code, x, y - h * 0.135, size, (c) => treat(c, stock.code));
    this.drawCoil(body, x, y, 0, 0.48);
    ui.text(x - w / 2 + 16 + tag / 2, tagY, stock.code, 22, `vending-code-${stock.code}`).setColor(
      '#3d174a',
    );
    ui.fitLabel(
      ui.text(x, y + h * 0.3, item.name, Math.min(22, h * 0.185), `vending-name-${stock.code}`),
      Math.min(236, w - 28),
    );
    ui.text(x + w / 2 - 17, tagY, `${stock.tickets} tix`, Math.min(21, w * 0.065))
      .setOrigin(1, 0.5)
      .setColor('#ffda8b');
    return { stock, x, y, icon };
  }

  private drawCoil(
    art: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    turn: number,
    alpha = 1,
  ): void {
    art.lineStyle(2.5, 0xd8e3e8, alpha);
    art.beginPath();
    for (let step = 0; step <= 36; step++) {
      const angle = (step / 36) * 6 * Math.PI;
      const sx = x - 44 + (step / 36) * 88 + Math.sin(angle + turn * Math.PI * 2) * 5;
      const sy = y + 4 + Math.cos(angle + turn * Math.PI * 2) * 7;
      if (step === 0) art.moveTo(sx, sy);
      else art.lineTo(sx, sy);
    }
    art.strokePath();
  }
}
