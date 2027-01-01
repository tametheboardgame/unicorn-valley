import Phaser from 'phaser';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { LUMA_SPRITE_TEXTURE_KEY, preloadLumaSprite } from '../story/LumaSpriteAsset';
import { getBrowserPipEggArcService } from '../story/browserPipEggArc';
import { createConfirmationButton } from '../ui/ConfirmationModalStyle';
import { NOTIFICATION_PALETTES } from '../ui/NotificationTheme';
import { createUiText, drawUiPanel } from '../ui/UiPrimitives';

const CENTRE = GAME_WIDTH / 2;
const NEST_Y = 458;

export class PipEggHatchScene extends Phaser.Scene {
  private readyToContinue = false;
  private closing = false;

  public constructor() {
    super('PipEggHatchScene');
  }

  public preload(): void {
    preloadLumaSprite(this);
  }

  public create(): void {
    this.readyToContinue = false;
    this.closing = false;
    const reduceMotion = isReducedMotionEnabled();
    this.cameras.main.setBackgroundColor('#211631');
    this.drawChamber();

    const caption = createUiText(this, CENTRE, 550, 'Something is moving inside the shell…', {
      align: 'center',
      color: '#f1d9ff',
      fontSize: '27px',
      wordWrap: { width: 560 },
    }).setOrigin(0.5);
    const title = createUiText(this, CENTRE, 125, 'The egg is hatching!', {
      color: NOTIFICATION_PALETTES.reward.text,
      fontSize: '44px',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const shell = this.add.ellipse(0, 0, 121, 160, 0xffedce).setStrokeStyle(5, 0xc497e0);
    const markings = createUiText(this, 0, 2, '✦  ☾', {
      color: '#956ab5',
      fontSize: '28px',
    }).setOrigin(0.5);
    const egg = this.add.container(CENTRE, NEST_Y - 80, [shell, markings]);
    if (!reduceMotion) {
      this.tweens.add({
        targets: egg,
        angle: { from: -6, to: 6 },
        duration: 250,
        repeat: 2,
        yoyo: true,
        ease: 'Sine.InOut',
      });
    }

    this.time.delayedCall(reduceMotion ? 450 : 1350, () => {
      egg.destroy(true);
      this.drawBrokenShell();
      const luma = this.textures.exists(LUMA_SPRITE_TEXTURE_KEY)
        ? this.add.image(CENTRE, 344, LUMA_SPRITE_TEXTURE_KEY).setDisplaySize(236, 236)
        : this.add.ellipse(CENTRE, 351, 132, 103, 0xcdb7ee);
      luma.setName('luma-hatch-reveal').setDepth(2);
      getVerticalSliceAudio().playOptionalActivitySfx('luma-chirp');
      if (!reduceMotion) {
        this.tweens.add({
          targets: luma,
          y: '-=8',
          duration: 920,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.InOut',
        });
      }
      title.setText('Hello, Luma!');
      caption.setText(
        'Luma will follow you on your adventures.\nShe can stay at home whenever you like.',
      );
      createConfirmationButton(this, {
        name: 'luma-hatch-welcome',
        x: CENTRE,
        y: 631,
        width: 266,
        height: 58,
        depth: 4,
        label: 'Welcome Luma',
        variant: 'primary',
        onActivate: () => this.finishHatch(caption),
      });
      this.readyToContinue = true;
    });

    const finishWithKey = (event: KeyboardEvent) => {
      if (event.repeat || !['Enter', 'Space', 'KeyE', 'Escape'].includes(event.code)) return;
      this.finishHatch(caption);
    };
    this.input.keyboard?.on('keydown', finishWithKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off('keydown', finishWithKey);
      getVerticalSliceAudio().stopOptionalActivitySfx(['luma-chirp']);
    });
  }

  private drawChamber(): void {
    const art = this.add.graphics();
    const palette = NOTIFICATION_PALETTES.reward;
    drawUiPanel(art, CENTRE, GAME_HEIGHT / 2, 772, 641, {
      fill: palette.fill,
      stroke: palette.border,
      lineWidth: 4,
      radius: 38,
    });
    art.fillStyle(0x261c44).fillRoundedRect(CENTRE - 339, 175, 678, 319, 145);
    for (let i = 0; i < 7; i += 1) {
      art
        .fillStyle(i < 4 ? 0xe8afed : 0xffd598, 0.06)
        .fillEllipse(CENTRE, 359, 611 - i * 58, 252 - i * 22);
    }
    for (let i = 0; i < 34; i += 1) {
      const x = CENTRE - 247 + ((i * 127) % 494);
      const y = 198 + ((i * 61) % 239);
      art
        .fillStyle(i % 2 ? 0xffdfa0 : 0xeec9ff, 0.25 + (i % 4) * 0.18)
        .fillCircle(x, y, i % 5 === 0 ? 3 : 1.5);
    }
    for (const x of [CENTRE - 208, CENTRE + 210]) {
      art.fillStyle(0xffe7a8, 0.78).fillTriangle(x, 262, x - 10, 283, x + 10, 283);
      art.fillTriangle(x, 304, x - 10, 283, x + 10, 283);
    }
    art.fillStyle(0x201730, 0.76).fillEllipse(CENTRE, NEST_Y + 18, 279, 64);
    art.fillStyle(0x9b6579).fillEllipse(CENTRE, NEST_Y, 232, 54);
    art.fillStyle(0xbc8a8d).fillEllipse(CENTRE, NEST_Y - 5, 207, 39);
    for (let i = 0; i < 3; i += 1) {
      art.lineStyle(2, 0xffd59a, 0.44).strokeEllipse(CENTRE, NEST_Y + i * 4, 220 - i * 22, 35);
    }
  }

  private drawBrokenShell(): void {
    const shell = this.add.graphics().setDepth(3);
    const shard = [
      [-51, 0],
      [-49, -16],
      [-30, -4],
      [-21, -22],
      [0, -12],
      [-3, 4],
      [-22, 13],
      [-41, 12],
    ];
    for (const side of [-1, 1]) {
      const fragment = shard.map(
        ([x, y]) => new Phaser.Math.Vector2(CENTRE + side * (x - 76), NEST_Y + y),
      );
      shell.fillStyle(0xffebca).fillPoints(fragment, true);
      shell.lineStyle(2, 0xd2a7dd, 0.9).strokePoints(fragment, true, true);
    }
  }

  private finishHatch(caption: Phaser.GameObjects.Text): void {
    if (this.closing || !this.readyToContinue) return;
    this.closing = true;
    try {
      getBrowserPipEggArcService().completeHatch();
      this.scene.start('CottageInteriorScene');
    } catch {
      this.closing = false;
      caption.setText('Luma is still here. Choose Welcome Luma to try saving again.');
    }
  }
}
