import type Phaser from 'phaser';
import { itemRegistry } from '../../content/registries';
import {
  STARLIGHT_VENDING_STOCK,
  type StarlightVendingMachine,
} from '../../content/starlightArcadeVendingStock';
import { formatArcadeTicketBalance } from '../economy/ArcadeTicketBalance';
import {
  getStarlightArcadeProgress,
  type StarlightArcadeService,
} from '../economy/StarlightArcadeService';
import { setInteractionModalActive } from '../interaction/InteractionModalState';
import { createConfirmationButton, createConfirmationPanel } from './ConfirmationModalStyle';
import { createUiText } from './UiPrimitives';

const DEPTH = 20_500;
const JAM_CHANCE = 0.1;
const OUTAGE_MS = 15_000;
const HATCH_Y = 521;
const START_MESSAGE = 'Enter a two-digit number and press OK.';
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', 'OK'];

type Stock = (typeof STARLIGHT_VENDING_STOCK)[StarlightVendingMachine][number];

interface Slot {
  stock: Stock;
  x: number;
  y: number;
  icon: Phaser.GameObjects.Text;
}

interface Machine {
  id: StarlightVendingMachine;
  title: string;
  colour: number;
}

export class StarlightVending {
  private readonly objects: Phaser.GameObjects.GameObject[] = [];
  private readonly jams = new Map<StarlightVendingMachine, { code: string; until: number }>();
  private machine?: Machine;
  private slots: Slot[] = [];
  private readonly handledKeys = new WeakSet<KeyboardEvent>();
  private code = '';
  private motion?: Phaser.Tweens.Tween;
  private repair?: Phaser.Time.TimerEvent;
  private animation!: Phaser.GameObjects.Graphics;
  private parcel!: Phaser.GameObjects.Text;
  private display!: Phaser.GameObjects.Text;
  private balance!: Phaser.GameObjects.Text;
  private feedback!: Phaser.GameObjects.Text;

  public constructor(
    private readonly scene: Phaser.Scene,
    private readonly arcade: StarlightArcadeService,
    private readonly onChange: () => void,
  ) {}

  public open(machine: Machine): void {
    if (this.machine) return;
    this.machine = machine;
    this.code = '';
    setInteractionModalActive(this.scene, true);
    this.scene.input.keyboard?.on('keydown', this.onKeyDown, this);
    this.objects.push(
      this.scene.add
        .rectangle(640, 360, 1280, 720, 0x2d213f, 0.78)
        .setScrollFactor(0)
        .setDepth(DEPTH - 1)
        .setInteractive(),
      ...createConfirmationPanel(this.scene, {
        x: 640,
        y: 360,
        width: 996,
        height: 606,
        name: 'starlight-vending-panel',
        accent: machine.colour,
        depth: DEPTH,
      }),
    );
    this.text(640, 103, machine.title, 38, 'starlight-vending-title');
    this.balance = this.text(640, 142, '', 22, 'starlight-vending-balance');
    const body = this.graphics(2);
    body.fillStyle(0x382c49).fillRoundedRect(175, 172, 587, 311, 18);
    body.fillStyle(0x4a5c71).fillRoundedRect(185, 182, 567, 291, 12);
    body.fillStyle(0x382c49).fillRoundedRect(792, 172, 306, 325, 16);
    body.fillStyle(0x252335).fillRoundedRect(815, 187, 260, 60, 10);
    body.fillStyle(0x614f69).fillRoundedRect(175, 489, 587, 58, 14);
    body.fillStyle(0x252335).fillRoundedRect(186, 499, 565, 37, 10);
    this.text(469, 558, 'Collection tray', 15);
    this.slots = STARLIGHT_VENDING_STOCK[machine.id].map((stock, index) =>
      this.drawSlot(body, stock, 327 + (index % 2) * 283, 226 + Math.floor(index / 2) * 96),
    );
    this.display = this.text(945, 217, '', 28, 'starlight-vending-display').setColor('#b2edd4');
    KEYS.forEach((key, index) => {
      this.button(
        858 + (index % 3) * 87,
        281 + Math.floor(index / 3) * 57,
        key,
        `key-${key.toLowerCase()}`,
        () => this.useKey(key),
        77,
        key === 'OK',
      );
    });
    this.animation = this.graphics(4, 'starlight-vending-coil');
    this.parcel = this.text(0, 0, '', 36, 'starlight-vending-parcel')
      .setDepth(DEPTH + 5)
      .setVisible(false);
    this.feedback = this.text(640, 583, START_MESSAGE, 22, 'starlight-vending-feedback');
    this.button(640, 624, 'Back to Arcade', 'close', () => this.close(), 238);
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
    for (const object of this.objects.splice(0)) object.destroy();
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
      this.feedback.setText(START_MESSAGE);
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
    this.feedback.setText('Dispensing…');
    this.display.setText(slot.stock.code);
    slot.icon.setVisible(false);
    this.parcel
      .setText(item.icon ?? '')
      .setPosition(slot.x, slot.y - 10)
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
          this.parcel.setPosition(
            slot.x + turn * 13 + Math.sin(time * 42) * 3,
            slot.y - 10 + turn * 9,
          );
          this.parcel.setAngle(turn * 24);
        } else {
          const fall = Math.max(0, (time - 0.49) / 0.51);
          this.parcel
            .setPosition(slot.x + 12 * turn, slot.y - 10 + (HATCH_Y - slot.y + 10) * fall ** 2)
            .setAngle(320 * fall);
        }
      },
      onComplete: () => {
        this.motion = undefined;
        this.animation.clear();
        if (jammed) {
          this.jams.set(machine, { code: slot.stock.code, until: this.scene.time.now + OUTAGE_MS });
          this.refreshDisplay();
          return;
        }
        slot.icon.setVisible(true);
        this.refreshDisplay();
        const result = this.arcade.buyVending(machine, slot.stock.id);
        if (result === 'purchased') {
          this.parcel.setAngle(0);
          this.onChange();
          this.refreshBalance();
        } else {
          this.parcel.setVisible(false);
        }
        this.feedback.setText(
          {
            purchased: `${item.name} added to your Bag. Spent ${slot.stock.tickets} tickets.`,
            insufficient: 'You need more arcade tickets for this treat.',
            'off-shelf': 'Choose a treat from this machine.',
            retry: 'The purchase could not be saved. Please try again.',
          }[result],
        );
      },
    });
  }

  private refreshDisplay(): void {
    if (!this.machine) return;
    const id = this.machine.id;
    const jam = this.jams.get(id);
    const remaining = jam ? jam.until - this.scene.time.now : 0;
    if (jam && remaining > 0) {
      this.display.setText('OUT OF SERVICE').setColor('#ffc397');
      this.feedback.setText('It got stuck! No tickets spent. Try again in a moment.');
      const slot = this.slots.find(({ stock }) => stock.code === jam.code);
      if (slot) {
        slot.icon.setVisible(false);
        this.parcel
          .setText(slot.icon.text)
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
    this.display.setText(this.code.padEnd(2, '–')).setColor('#b2edd4');
  }

  private refreshBalance(): void {
    const save = this.arcade.read();
    this.balance.setText(save ? formatArcadeTicketBalance(save) : 'Ticket balance unavailable');
  }

  private drawSlot(body: Phaser.GameObjects.Graphics, stock: Stock, x: number, y: number): Slot {
    const item = itemRegistry.get(stock.id);
    body.fillStyle(0x334458).fillRoundedRect(x - 129, y - 37, 258, 83, 9);
    body.fillStyle(0xa5c3c7, 0.55).fillRect(x - 123, y + 35, 246, 3);
    body.fillStyle(0xf7d397).fillRoundedRect(x - 119, y - 30, 42, 25, 6);
    const icon = this.text(x, y - 10, item.icon ?? '', 32);
    this.drawCoil(body, x, y, 0, 0.53);
    this.text(x - 98, y - 18, stock.code, 18, `vending-code-${stock.code}`);
    const label = this.text(x, y + 23, item.name, 16, `vending-name-${stock.code}`).setColor(
      '#fff1d7',
    );
    label.setScale(Math.min(1, 236 / label.width));
    this.text(x + 98, y - 18, `${stock.tickets} tix`, 14).setColor('#ffdc91');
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

  private text(x: number, y: number, text: string, size: number, name = '') {
    const object = createUiText(this.scene, x, y, text, {
      color: '#533c65',
      fontSize: `${size}px`,
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH + 3)
      .setName(name);
    this.objects.push(object);
    return object;
  }

  private graphics(layer: number, name = '') {
    const object = this.scene.add
      .graphics()
      .setScrollFactor(0)
      .setDepth(DEPTH + layer)
      .setName(name);
    this.objects.push(object);
    return object;
  }

  private button(
    x: number,
    y: number,
    label: string,
    name: string,
    onActivate: () => void,
    width: number,
    primary = false,
  ) {
    this.objects.push(
      ...createConfirmationButton(this.scene, {
        x,
        y,
        width,
        height: 49,
        label,
        name: `starlight-vending-${name}`,
        depth: DEPTH + 6,
        onActivate,
        variant: primary ? 'primary' : 'secondary',
      }).objects,
    );
  }
}
