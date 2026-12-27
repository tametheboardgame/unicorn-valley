import type Phaser from 'phaser';
import type { FireflyColour } from './FireflyLanternRules';
export const GROVE = 'firefly-lantern-grove';
const colours = {
  yellow: 0xffdb4e,
  blue: 0x75caff,
  pink: 0xff80aa,
  purple: 0xc187fc,
  green: 0x69e3aa,
};
export function drawFirefly(scene: Phaser.Scene, colour: FireflyColour, size: number) {
  const light = colours[colour];
  const target = colour === 'yellow';
  const g = scene.add.graphics().setName(target ? 'firefly-star' : 'firefly-cross');
  for (let r = 78; r > 32; r -= 6) g.fillStyle(light, 0.09).fillCircle(0, 0, r);
  for (const side of [-1, 1]) {
    g.lineStyle(4, 0x3d2547).lineBetween(side * 5, -28, side * 16, -40);
    g.fillStyle(light).fillCircle(side * 16, -40, 5);
    g.fillStyle(0x352751).fillEllipse(side * 27, -8, 48, 31);
    g.fillStyle(0xc2f6ff).fillEllipse(side * 27, -8, 42, 25);
    g.fillStyle(0xffffff).fillEllipse(side * 32, -13, 20, 7);
    g.fillStyle(0xa8cddf).fillEllipse(side * 22, 9, 31, 17);
  }
  g.fillStyle(0x422445).fillCircle(0, 12, 29).fillCircle(0, -16, 23);
  g.fillStyle(light).fillCircle(0, 15, 25);
  g.lineStyle(3, 0xfffae1).strokeCircle(0, 15, 24);
  g.fillStyle(0xffce8f).fillEllipse(0, -14, 42, 32);
  for (const d of [-1, 1]) {
    g.fillStyle(0x321636).fillEllipse(d * 9, -16, 6, 9);
    g.fillStyle(0xfffdf3).fillCircle(d * 9 - 1, -18, 1.6);
    g.fillStyle(0xff8b86).fillEllipse(d * 14, -9, 7, 4);
  }
  g.lineStyle(2, 0x321636).beginPath().arc(0, -11, 4, 0.15, 3).strokePath();
  if (target) {
    g.fillStyle(0x743d25).beginPath();
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI) / 5 - Math.PI / 2,
        r = k % 2 === 0 ? 19 : 9;
      if (!k) g.moveTo(0, 16 - r);
      else g.lineTo(r * Math.cos(a), 16 + r * Math.sin(a));
    }
    g.closePath().fillPath();
    g.fillStyle(0xfffbd7).fillCircle(0, 16, 5);
  } else {
    g.lineStyle(7, 0x271d42).lineBetween(-11, 4, 11, 26).lineBetween(11, 4, -11, 26);
  }
  g.setScale(Math.max(0.88, size / 112));
  return g;
}

import { drawEnamel, ENAMEL_INK } from '../ui/UiEnamel';
import { createLabelledUiAction, createUiText } from '../ui/UiPrimitives';
import type { LanternLayout } from './FireflyLanternLayout';
import { drawNotificationSurface, NOTIFICATION_PALETTES } from '../ui/NotificationTheme';
export type LanternChoice = { text: string; name: string; run: () => void };

export class LanternView {
  constructor(
    private scene: Phaser.Scene,
    public grid: LanternLayout,
  ) {}
  private label(
    x: number,
    y: number,
    s: string,
    max: number,
    size = this.grid.font,
    colour = ENAMEL_INK,
  ) {
    const label = createUiText(this.scene, x, y, s, {
      fontSize: size + 'px',
      fontStyle: 'bold',
      color: colour,
      align: 'center',
    }).setOrigin(0.5);
    if (label.width > max) label.setScale(max / label.width);
    return label;
  }
  private action(
    x: number,
    y: number,
    width: number,
    height: number,
    choice: LanternChoice,
    gold = false,
  ) {
    const pen = this.scene.add.graphics();
    const draw = (focus = false) =>
      drawEnamel(
        pen.clear(),
        x,
        y,
        width,
        height,
        gold ? 'gold' : 'plum',
        Math.min(24, height * 0.35),
        focus,
      );
    draw();
    const { label, hit } = createLabelledUiAction(
      this.scene,
      x,
      y,
      width,
      height,
      choice.text,
      choice.run,
      choice.name,
    );
    label
      .setColor(gold ? '#3c2547' : ENAMEL_INK)
      .setFontSize(this.grid.font)
      .setAlign('center');
    label.setScale(Math.min(1, (width - 22) / label.width, (height - 10) / label.height));
    hit.on('pointerover', () => draw(true)).on('pointerout', () => draw(false));
  }
  private group(start: number, name: string, depth: number) {
    return this.scene.add
      .container(0, 0, this.scene.children.list.slice(start))
      .setDepth(depth)
      .setName(name);
  }
  hud(back: LanternChoice, menu: LanternChoice, catchLight: LanternChoice) {
    const { cx, width: w, height: h, tall, band, button, font, bottom, unit } = this.grid;
    this.scene.cameras.main.setBackgroundColor('#142137');
    if (this.scene.textures.exists(GROVE)) {
      const picture = this.scene.add.image(cx, h / 2, GROVE);
      picture.setScale(Math.max(w / picture.width, h / picture.height));
    }
    const start = this.scene.children.length;
    const plate = this.scene.add.graphics();
    const reserved = Math.max(123 * unit, 118);
    const bw = Math.min(172, (w - reserved - 42) / 2);
    const by = button / 2 + 12;
    this.action(12 + bw / 2, by, bw, button, back);

    const top = tall ? button + 24 : 12;
    const left = tall ? 12 : bw * 2 + 36;
    const available = tall ? w - 24 : w - left - reserved;
    const tx = left + available / 2;
    drawEnamel(plate, tx, top + button / 2, available, button, 'panel', 22);
    this.label(
      tx - available * 0.24,
      top + button / 2,
      'Firefly Lantern',
      available * 0.43,
      font + 6,
    );
    const score = this.label(
      tx + available * 0.218,
      top + button / 2,
      '',
      available * 0.48,
      font,
      '#ffdf8d',
    ).setName('firefly-score');
    const instruction = this.label(cx, band - font * 0.79, '', w - 42, font).setName(
      'firefly-instructions',
    );
    const cut = band - font * 0.79;
    plate.fillStyle(0x12162c, 0.9).fillRoundedRect(14, cut - font * 0.76, w - 28, font * 1.55, 16);
    const catchW = Math.min(244, w * 0.43);
    const statusWidth = tall ? w - 24 : w - catchW - 52;
    const statusX = tall ? cx : 14 + statusWidth / 2;
    const statusY = tall ? bottom + font * 1.4 : h - button / 2 - 14;
    drawEnamel(plate, statusX, statusY, statusWidth, tall ? font * 2 : button, 'panel', 21);
    const status = this.label(statusX, statusY, '', statusWidth - 30, font).setName(
      'firefly-status',
    );
    this.group(start, 'firefly-lantern-ui', 100);
    const pauseStart = this.scene.children.length;
    this.action(24 + 1.5 * bw, by, bw, button, menu);

    this.action(
      tall ? cx : w - catchW / 2 - 16,
      h - button / 2 - 14,
      catchW,
      button,
      catchLight,
      true,
    );
    const actions = this.group(pauseStart, 'lantern-actions', 101);
    return { status, score, instruction, actions };
  }
  fit(label: Phaser.GameObjects.Text, text: string) {
    const { width: w, unit, tall } = this.grid;
    const scoreSpace =
      (tall
        ? w - 24
        : w -
          Math.min(172, (w - Math.max(123 * unit, 118) - 42) / 2) * 2 -
          36 -
          Math.max(123 * unit, 118)) * 0.49;
    const max =
      label.name === 'firefly-score'
        ? scoreSpace
        : label.name === 'firefly-instructions'
          ? w - 45
          : tall
            ? w - 55
            : w - Math.min(244, w * 0.43) - 84;
    label.setText(text).setScale(1);
    if (label.width > max) label.setScale(max / label.width);
  }
  dialog(
    name: string,
    title: string,
    copy: string,
    reward: string,
    choices: LanternChoice[],
    earned = false,
  ) {
    const { width: w, height: h, cx, button, font, stacked, tall } = this.grid;
    const start = this.scene.children.length;
    const result = name === 'firefly-result-panel';
    const pw = Math.min(850, w - 34);
    const bh = Math.max(button, result ? 64 : 86);
    const rows = stacked ? choices.length : 1;
    const ph = Math.min(h - 28, Math.max(390, (bh + 13) * rows + font * (result ? 9 : 5) + 68));
    const middle = Math.min(h - 14 - ph / 2, h / 2 + (tall ? 0 : 10));
    const top = middle - ph / 2;
    const panel = this.scene.add
      .rectangle(cx, middle, pw, ph, 0x30213f, 0.98)
      .setStrokeStyle(5, 0xe0b481);
    panel.setName('lantern-card');
    const content = ph - (bh + 13) * rows - 30;
    const titleY = top + content * (result ? 0.16 : 0.27);
    this.label(cx, titleY, title, pw - 38, font + 10);
    const note = this.label(cx, top + content * (result ? 0.49 : 0.66), copy, pw - 52, font);
    if (note.displayHeight > content * 0.41) note.setScale((content * 0.41) / note.height);
    if (result) {
      const ry = top + content * 0.87;
      const surface = this.scene.add.graphics().setName('firefly-wonderbook-reward');
      const text = this.label(
        cx,
        ry,
        reward,
        pw - 70,
        font - 1,
        earned ? NOTIFICATION_PALETTES.wonderbook.text : '#ffdc88',
      );
      if (earned)
        drawNotificationSurface(
          surface,
          'wonderbook',
          cx,
          ry,
          text.displayWidth + 32,
          text.displayHeight + 12,
        );
    }
    const cell = (pw - 38) / choices.length;
    choices.forEach((choice, i) => {
      this.action(
        stacked ? cx : cx + (i - (choices.length - 1) / 2) * cell,
        top + ph - 23 - bh / 2 - (stacked ? (choices.length - 1 - i) * (bh + 13) : 0),
        stacked ? pw - 56 : cell - 14,
        bh,
        choice,
        result && i === 0,
      );
    });
    return this.group(start, name, 120);
  }
}
