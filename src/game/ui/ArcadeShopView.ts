import { createPaintedCanvasTexture } from '../visual/PaintedCanvasTexture';
import type Phaser from 'phaser';
import { type Brush, night } from '../activities/ArcadeArt';
import { border } from '../activities/CabinetArt';
import { arcadeLayout } from '../minigames/ArcadeLayout';
import { createConfirmationButton } from './ConfirmationModalStyle';
import { createUiText } from './UiPrimitives';

const DEPTH = 20500;

/** Temporary full-screen shop in the arcade. Only the display is rebuilt on a resize. */
export class ArcadeShopView {
  private readonly objects: Phaser.GameObjects.GameObject[] = [];
  private readonly textures: string[] = [];
  private restore?: () => void;
  private redraw?: () => void;
  public layout = arcadeLayout(1280, 720);

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly prefix: string,
  ) {}
  public open(redraw: () => void) {
    const scale = this.scene.scale;
    const { width, height } = scale.gameSize;
    this.redraw = redraw;
    scale.on('resize', this.refresh, this);
    this.restore = () => {
      scale.off('resize', this.refresh, this);
      scale.setGameSize(width, height);
    };
    this.refresh(true);
  }
  public refresh(force: unknown = false) {
    const scale = this.scene.scale;
    const next = arcadeLayout(scale.parentSize.width || 1280, scale.parentSize.height || 720);
    if (
      force !== true &&
      next.width === this.layout.width &&
      next.height === this.layout.height &&
      next.touch === this.layout.touch
    )
      return;
    this.layout = next;
    this.redraw?.();
  }
  public close() {
    this.clear();
    this.redraw = undefined;
    this.restore?.();
    this.restore = undefined;
  }
  private clear() {
    for (const obj of this.objects.splice(0)) obj.destroy();
    for (const key of this.textures.splice(0)) this.scene.textures.remove(key);
  }
  private paint(name: string, w: number, h: number, draw: (c: Brush) => void) {
    const key = this.prefix + '-' + name;
    if (!createPaintedCanvasTexture(this.scene, key, w, h, draw))
      throw new Error('Unable to draw ' + key);
    this.textures.push(key);
    return key;
  }
  public panel(title: string, tone: string) {
    this.clear();
    const { width: w, height: h, cx, unit, tall, touch } = this.layout;
    this.scene.scale.setGameSize(w, h);
    const top = tall ? Math.max(126, 82 * unit) : Math.min(109, h * 0.162);
    const bottom = h - touch - 81;
    const panel = this.paint('sky', w, h, (c) => {
      night(c, this.layout, tone);
      border(c, 31, top, w - 62, bottom - top, tone);
    });
    this.objects.push(
      this.scene.add
        .image(0, 0, panel)
        .setOrigin(0)
        .setInteractive()
        .setScrollFactor(0)
        .setDepth(DEPTH)
        .setName(this.prefix + '-panel'),
    );
    const heading = this.text(
      cx,
      top * 0.32,
      title,
      Math.min(43, top * 0.42),
      this.prefix + '-title',
    )
      .setFontStyle('italic bold')
      .setStroke('#311843', 6)
      .setShadow(0, 4, '#d95591', 0, true, true);
    this.fitLabel(heading, w - (tall ? 200 : 290) * unit);
    const balance = this.text(
      cx,
      top * 0.69,
      '',
      Math.min(26, top * 0.25),
      this.prefix + '-balance',
    ).setColor('#ffda88');
    return { top: top + 13, area: bottom - top - 26, balance, bottom };
  }
  public icon(index: string, x: number, y: number, size: number, draw: (c: Brush) => void) {
    const key = this.paint(index, 128, 128, draw);
    return this.image(x, y, key).setDisplaySize(size, size).setName(key);
  }
  public image(x: number, y: number, key: string) {
    const image = this.scene.add
      .image(x, y, key)
      .setScrollFactor(0)
      .setDepth(DEPTH + 3);
    this.objects.push(image);
    return image;
  }
  public text(x: number, y: number, value: string, size: number, name = '') {
    const label = createUiText(this.scene, x, y, value, {
      color: '#fff4d8',
      fontSize: `${Math.round(size)}px`,
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH + 3)
      .setName(name);
    this.objects.push(label);
    return label;
  }
  public fitLabel(label: Phaser.GameObjects.Text, room: number) {
    return label.setScale(Math.min(1, Math.max(1, room) / Math.max(1, label.width)));
  }
  public graphics(layer: number, name = '') {
    const art = this.scene.add
      .graphics()
      .setScrollFactor(0)
      .setDepth(DEPTH + layer)
      .setName(name);
    this.objects.push(art);
    return art;
  }
  public button(
    x: number,
    y: number,
    width: number,
    height: number,
    label: string,
    name: string,
    onActivate: () => void,
    primary = false,
  ) {
    const button = createConfirmationButton(this.scene, {
      x,
      y,
      width,
      height,
      label,
      name: this.prefix + '-' + name,
      depth: DEPTH + 6,
      onActivate,
      variant: primary ? 'primary' : 'secondary',
    });
    button.label.setFontSize(Math.round(Math.min(label.length === 1 ? 36 : 25, height * 0.47)));
    this.fitLabel(button.label, width - 12);
    this.objects.push(...button.objects);
    return button;
  }
  public footer(feedback: string, close: () => void) {
    const { height: h, touch, cx, width: w, unit } = this.layout;
    this.button(
      cx,
      h - touch / 2 - 13,
      Math.max(250, 167 * unit),
      touch,
      'Back to Arcade',
      'close',
      close,
    );
    return this.fitLabel(
      this.text(cx, h - touch - 43, feedback, Math.max(22, 15 * unit), this.prefix + '-feedback'),
      w - 30,
    );
  }
}
