import Phaser from 'phaser';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { ActivityAudio, playActivitySfx } from '../audio/ActivityAudio';
import { ArcadeCabinetRound } from '../minigames/ArcadeCabinetRound';
import { ArcadeKeyboardControls } from '../minigames/ArcadeKeyboardControls';
import type { TablePoint } from '../minigames/ArcadeTablePhysics';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { returnFromMiniGame } from '../minigames/MiniGameLauncher';
import { type MiniGameSession, readMiniGameSession } from '../minigames/MiniGameSession';
import { malletTarget, type PierPuckLayout, pierPuckLayout } from '../minigames/PierPuckLayout';
import {
  advancePierPuck,
  createPierPuckMatch,
  KEEPERS,
  PIER_PUCK_GOALS_TO_WIN,
  PIER_PUCK_MALLET_RADII,
  PIER_PUCK_TABLE,
  PIER_PUCK_TICKETS_PER_GOAL,
  type PierPuckMatch,
} from '../minigames/PierPuckRules';
import { defineSceneContract } from '../scenes/SceneCompositionContract';
import { bindSceneLifecycle } from '../scenes/SceneLifecycleScope';
import { drawEnamel } from '../ui/UiEnamel';
import { createUiActionHitTarget, createUiText } from '../ui/UiPrimitives';
import { createPaintedCanvasTexture } from '../visual/PaintedCanvasTexture';
import { paintPier, paintPuckPiece } from './PierPuckArt';
import { nextStep, type PracticeStep, practiceRow } from './TablePractice';

export const PIER_PUCK_CONTRACT = defineSceneContract({
  key: 'PierPuckScene',
  category: 'activity',
  loadBoundary: 'on-demand',
  audioContext: 'activity',
  persistence: 'none',
  spawnReturn: 'return-payload',
  shell: 'none',
  interaction: 'scene-owned',
  responsive: 'touch-adaptive',
  teardown: 'scene-lifecycle-scope',
  testTags: ['mini-game', 'touch'],
});

type MatchStatus = 'ready' | 'playing' | 'paused' | 'result' | 'save-retry';

export class PierPuckScene extends Phaser.Scene {
  private readonly effectsAudio = new ActivityAudio();
  private step: PracticeStep = 1;
  private choices: Phaser.GameObjects.GameObject[] = [];
  private choose(i: PracticeStep) {
    if (this.state !== 'ready' || this.cabinet.isPaid) return;
    this.step = i;
    this.ready();
    this.message.setText(
      [
        'Draw the keeper wide. Aim down the middle.',
        'Drag your star or use WASD / arrows.',
        'The keeper comes out. Bank off a wall.',
      ][i],
    );
  }
  private showChoices() {
    for (const o of this.choices.splice(0)) o.destroy();
    if (this.cabinet.isPaid || this.state !== 'ready') return;
    const { rink } = this.layout;
    this.choices = practiceRow(
      this.layout,
      rink.y + rink.height * 0.345,
      this.step,
      KEEPERS,
      (x, y, w, h, label, i, selected) => {
        const from = this.children.length;
        this.button('pier-puck-keeper-' + i, x, y, w, h, label, selected, () => this.choose(i), 7);
        return this.children.list.slice(from);
      },
    );
  }
  private session!: MiniGameSession;
  private cabinet!: ArcadeCabinetRound;
  private match!: PierPuckMatch;
  private state: MatchStatus = 'ready';
  private target!: TablePoint;
  private pointerId: number | null = null;
  private controls!: ArcadeKeyboardControls;
  private layout!: PierPuckLayout;
  private action!: Phaser.GameObjects.Text;
  private draggingPad = false;
  private padMarker?: Phaser.GameObjects.Image;
  private reduced = false;
  private trail!: Phaser.GameObjects.Graphics;
  private lastPuck?: TablePoint;
  private flash!: Phaser.GameObjects.Graphics;
  private burstAge = 1;
  private readonly texturesOwned: string[] = [];
  private servePanel!: Phaser.GameObjects.Graphics;
  private stars!: Phaser.GameObjects.Graphics;
  private readonly hud: Phaser.GameObjects.GameObject[] = [];
  private message!: Phaser.GameObjects.Text;
  private tally!: Phaser.GameObjects.Text;
  private playerScore!: Phaser.GameObjects.Text;
  private keeperScore!: Phaser.GameObjects.Text;
  private serve!: Phaser.GameObjects.Text;
  private readonly result: Phaser.GameObjects.GameObject[] = [];
  private mallet!: Phaser.GameObjects.Image;
  private keeper!: Phaser.GameObjects.Image;
  private puck!: Phaser.GameObjects.Image;

  public constructor() {
    super(PIER_PUCK_CONTRACT.key);
  }

  public create(data: unknown): void {
    const session = readMiniGameSession(data);
    if (!session || session.gameId !== MINI_GAME_IDS.pierPuck) {
      this.scene.start('TitleScene');
      return;
    }
    this.step = 1;
    this.session = session;
    this.cabinet = new ArcadeCabinetRound(session);
    this.reduced = isReducedMotionEnabled();
    const { width, height } = this.scale.gameSize;
    const layout = () =>
      pierPuckLayout(this.scale.parentSize.width || width, this.scale.parentSize.height || height);
    this.layout = layout();
    this.createTable();
    this.ready();
    const resize = () => {
      const next = layout();
      if (
        next.width === this.layout.width &&
        next.height === this.layout.height &&
        next.touch === this.layout.touch &&
        Math.abs(next.unit - this.layout.unit) < 0.01
      )
        return;
      this.pause();
      const message = this.message.text;
      const action = this.action.text;
      const balance = this.tally.text;
      this.clearTable();
      this.layout = next;
      this.createTable();
      this.showChoices();
      this.action.setText(action);
      this.message.setText(message);
      this.tally.setText(balance);
      this.paintMatch();
      if (this.state === 'result' || this.state === 'save-retry') this.showResult();
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, resize);
    bindSceneLifecycle(this.events).own(() => {
      this.scale.off(Phaser.Scale.Events.RESIZE, resize);
      this.clearTable();
      this.scale.setGameSize(width, height);
    });
    this.controls = new ArcadeKeyboardControls(this, {
      action: () => this.activate(),
      back: () => this.leave(),
      direction: (d, repeat) => {
        if (!repeat && (d === 'left' || d === 'right')) this.choose(nextStep(this.step, d));
      },
    });
    this.input.on('pointermove', this.movePointer, this);
    this.input.on('pointerup', this.releasePointer, this);
    this.input.on('pointerupoutside', this.releasePointer, this);
    this.game.events.on(Phaser.Core.Events.BLUR, this.pause, this);
    bindSceneLifecycle(this.events).own(() => {
      this.input.off('pointermove', this.movePointer, this);
      this.input.off('pointerup', this.releasePointer, this);
      this.input.off('pointerupoutside', this.releasePointer, this);
      this.game.events.off(Phaser.Core.Events.BLUR, this.pause, this);
      this.pointerId = null;
      this.result.length = 0;
    });
  }

  public update(_time: number, delta: number): void {
    for (const label of [this.message, this.tally]) {
      label.setScale(Math.min(1, label.getData('maxWidth') / Math.max(1, label.width)));
    }
    if (this.state !== 'playing') return;
    const { player, goals } = this.match;
    const beforeGoals = goals.player + goals.keeper;
    const wasServing = this.match.serveSeconds > 0;
    const moveX = this.controls.horizontal;
    const moveY = this.controls.vertical;
    const steering = moveX !== 0 || moveY !== 0;
    const target = steering ? { x: player.x + moveX * 96, y: player.y + moveY * 96 } : this.target;
    const contact = advancePierPuck(this.match, delta / 1000, target);
    if (steering) this.target = { x: player.x, y: player.y };
    const scored = beforeGoals !== goals.player + goals.keeper;
    if (scored) {
      this.burstAge = 0;
      playActivitySfx('table-score');
    } else if (contact) this.effectsAudio.contact(_time);
    this.paintMatch();
    this.effects(delta);
    if (wasServing && this.match.serveSeconds <= 0)
      this.message.setText('Push the puck into the blue goal.');
    if (this.match.winner) {
      this.finish();
    } else if (scored) {
      this.message.setText(
        this.match.scorer === 'player' ? 'Great shot!' : 'Next puck. You can do it!',
      );
    } else if (!wasServing && this.match.serveSeconds > 0) {
      this.message.setText('Fresh puck from the centre.');
    }
  }

  private clearTable(): void {
    for (const o of this.choices.splice(0)) o.destroy();
    for (const object of [...this.hud.splice(0), ...this.result.splice(0)]) object.destroy();
    for (const name of this.texturesOwned.splice(0)) this.textures.remove(name);
    this.padMarker = undefined;
    this.lastPuck = undefined;
    this.pointerId = null;
  }

  private texture(name: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
    const id = `pier-puck-art-${name}`;
    if (!createPaintedCanvasTexture(this, id, w, h, draw))
      throw new Error('Could not prepare Pier Puck artwork');
    this.texturesOwned.push(id);
    return id;
  }

  private button(
    name: string,
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    primary: boolean,
    onPress: () => void,
    layer = 5,
  ) {
    const plate = this.add.graphics().setDepth(layer);
    const hit = createUiActionHitTarget(this, x, y, w, h, name).setDepth(layer + 1);
    const text = this.text(
      x,
      y,
      label,
      label === 'Back' ? Math.min(h * 0.39, w / 4) : Math.min(h * 0.42, w / 10.5),
    )
      .setColor(primary ? '#482445' : '#fff6eb')
      .setName(`${name}-label`)
      .setDepth(layer + 2);
    const redraw = (over: boolean) =>
      drawEnamel(
        plate.clear(),
        x,
        y,
        w,
        h,
        primary ? 'gold' : 'plum',
        Math.min(h * 0.47, 29),
        over,
      );
    redraw(false);
    let pressed: number | null = null;
    hit.on('pointerover', () => redraw(true));
    hit.on('pointerdown', (p: Phaser.Input.Pointer) => {
      pressed = p.id;
      redraw(true);
    });
    hit.on('pointerout', () => {
      pressed = null;
      redraw(false);
    });
    hit.on('pointerup', (p: Phaser.Input.Pointer) => {
      const activate = p.id === pressed;
      pressed = null;
      redraw(false);
      if (activate) onPress();
    });
    if (layer > 9) this.result.push(plate, hit, text);
    return text;
  }

  private createTable(): void {
    const {
      width: w,
      height: h,
      rink,
      pad,
      tall,
      header,
      footer,
      scale,
      touch,
      unit,
    } = this.layout;
    const firstChild = this.children.length;
    this.scale.setGameSize(w, h);
    const centre = w / 2,
      left = rink.x;
    const board = this.texture('pier', w, h, (c) => paintPier(c, this.layout));
    this.add.image(0, 0, board).setOrigin(0).setName('pier-puck-table');
    const piece = (kind: 'player' | 'keeper' | 'disc', radius: number) => {
      const id = this.texture(kind, 160, 160, (c) => paintPuckPiece(c, kind));
      return this.add
        .image(0, 0, id)
        .setScale((scale * radius) / 50)
        .setDepth(2)
        .setName(`pier-puck-${kind}`);
    };
    this.trail = this.add.graphics().setDepth(1);
    this.mallet = piece('player', PIER_PUCK_MALLET_RADII.player);
    this.keeper = piece('keeper', PIER_PUCK_MALLET_RADII.keeper);
    this.puck = piece('disc', 12).setDepth(3);
    this.flash = this.add.graphics().setDepth(3);
    this.stars = this.add.graphics().setDepth(2);
    const score = (player: boolean) => {
      const pos = this.scorePosition(player);
      const { x, y, width, height } = pos;
      this.add
        .graphics()
        .fillStyle(0x1b163e, 0.94)
        .fillRoundedRect(x - width / 2, y - height / 2, width, height, height / 2)
        .lineStyle(2, player ? 0xff92c9 : 0x81efff)
        .strokeRoundedRect(x - width / 2, y - height / 2, width, height, height / 2);
      this.add
        .image(x - width * 0.33, y, player ? this.mallet.texture.key : this.keeper.texture.key)
        .setDisplaySize(height * 1.06, height * 1.06);
      this.text(
        x + width * 0.02,
        y - height * 0.18,
        player ? 'You' : 'Keeper',
        Math.min(height * 0.325, width * 0.091),
      ).setColor(player ? '#ffbddd' : '#a4faff');
      return this.text(x + width * 0.349, y, '', height * 0.55).setName(
        player ? 'pier-puck-player-score' : 'pier-puck-keeper-score',
      );
    };
    this.playerScore = score(true);
    this.keeperScore = score(false);
    const backWidth = Math.min(w * 0.18, Math.max(170 * this.layout.ratio, 115 * unit));
    this.button(
      'pier-puck-back',
      backWidth / 2 + 18,
      tall ? header * 0.3 : header / 2,
      backWidth,
      touch,
      w < 750 || unit / this.layout.ratio > 1.7
        ? 'Back'
        : this.cabinet.isPaid
          ? 'Back to Arcade'
          : 'Back to Games',
      false,
      () => this.leave(),
    );
    this.servePanel = this.add.graphics().setDepth(4);
    this.serve = this.text(centre, rink.y + rink.height * 0.33, '', Math.max(22, 15 * unit))
      .setDepth(5)
      .setName('pier-puck-serve');
    const actionWidth = tall ? Math.min(430, w * 0.78) : Math.max(295, 202 * unit);
    const buttonY = h - (tall ? touch / 2 + 21 : footer / 2);
    this.action = this.button(
      'pier-puck-action',
      tall ? centre : w - actionWidth / 2 - 25,
      buttonY,
      actionWidth,
      touch,
      '',
      true,
      () => this.activate(),
    );
    const font = tall ? Math.max(22, 14 * unit) : Math.max(19, 13 * unit);
    const textY = tall ? buttonY - touch / 2 - font * 1.95 : buttonY;
    const textX = tall ? centre : (w - actionWidth - 50) / 2;
    const room = tall ? w - 26 : w - actionWidth - 80;
    this.tally = this.text(textX, textY - (font * 1.15) / 2, '', font * 0.91)
      .setColor('#ffd784')
      .setName('pier-puck-tally');
    this.message = this.text(textX, textY + (font * 1.15) / 2, '', font)
      .setName('pier-puck-message')
      .setAlign('center');
    for (const label of [this.message, this.tally]) {
      label.setStroke('#160e35', 4);
      label.setData('maxWidth', room);
    }
    const drag = (padInput: boolean) => (p: Phaser.Input.Pointer) => {
      if (this.state !== 'playing' || this.pointerId !== null) return;
      this.pointerId = p.id;
      this.draggingPad = padInput;
      this.movePointer(p);
    };
    this.add
      .rectangle(
        left + rink.width / 2,
        rink.y + rink.height * 0.75,
        rink.width,
        rink.height * 0.5,
        0,
        0,
      )
      .setName('pier-puck-drag')
      .setData('activity-owned-audio', true)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', drag(false));
    if (pad) {
      this.text(centre, pad.y - 29, 'Drag here or on the rink', Math.max(22, 14 * unit)).setStroke(
        '#160e35',
        5,
      );
      this.padMarker = this.add
        .image(0, 0, this.mallet.texture.key)
        .setDisplaySize(85, 85)
        .setAlpha(0.86);
      this.add
        .rectangle(centre, pad.y + pad.height / 2, pad.width, pad.height, 0, 0)
        .setName('pier-puck-pad')
        .setData('activity-owned-audio', true)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', drag(true));
    }
    this.hud.push(...this.children.list.slice(firstChild));
  }

  private scorePosition(player: boolean) {
    const { width: w, header, tall, ratio } = this.layout;
    return {
      x: w * (0.5 + (player ? -1 : 1) * (tall ? 0.225 : 0.207)),
      y: header * (tall ? 0.76 : 0.5),
      width: tall ? Math.min(w * 0.41, 310) : 204 * ratio,
      height: tall ? Math.min(84, header * 0.37) : 60 * ratio,
    };
  }

  private paintMatch(): void {
    const { player, keeper, puck, goals, serveSeconds } = this.match;
    const { scale, rink, pad } = this.layout;
    this.mallet.setPosition(rink.x + player.x * scale, rink.y + player.y * scale);
    this.keeper.setPosition(rink.x + keeper.x * scale, rink.y + keeper.y * scale);
    this.puck.setPosition(rink.x + puck.x * scale, rink.y + puck.y * scale);
    if (pad)
      this.padMarker?.setPosition(
        pad.x + (player.x / PIER_PUCK_TABLE.width) * pad.width,
        pad.y + ((player.y * 2) / PIER_PUCK_TABLE.height - 1) * pad.height,
      );
    if (
      this.playerScore.text !== String(goals.player) ||
      this.keeperScore.text !== String(goals.keeper)
    ) {
      this.playerScore.setText(String(goals.player));
      this.keeperScore.setText(String(goals.keeper));
      this.stars.clear();
      for (const side of ['player', 'keeper'] as const) {
        const { x, y, width, height } = this.scorePosition(side === 'player');
        for (let i = 0; i < PIER_PUCK_GOALS_TO_WIN; i++) {
          const active = i < goals[side];
          this.stars
            .fillStyle(active ? 0xffdc75 : 0x544777)
            .fillCircle(
              x + width * 0.02 + (i - 1) * height * 0.29,
              y + height * 0.19,
              height * 0.09,
            );
        }
      }
    }
    const announce =
      this.state === 'paused'
        ? 'Paused'
        : this.state === 'playing' && serveSeconds > 0
          ? this.match.scorer === 'player'
            ? 'You scored!'
            : this.match.scorer === 'keeper'
              ? 'Keeper scored!'
              : 'Puck incoming!'
          : '';
    if (this.serve.text !== announce) {
      this.serve.setText(announce);
      this.servePanel.clear();
      if (announce) {
        const { x, y, width, height } = this.serve;
        this.servePanel
          .fillStyle(0x171333, 0.94)
          .fillRoundedRect(x - width / 2 - 21, y - height / 2 - 7, width + 42, height + 14, 20);
      }
    }
  }

  private effects(delta: number) {
    if (this.reduced) return;
    const { rink, scale } = this.layout;
    const { x, y } = this.puck;
    this.trail.clear();
    this.flash.clear();
    if (this.lastPuck && this.match.serveSeconds <= 0) {
      const dx = x - this.lastPuck.x,
        dy = y - this.lastPuck.y;
      const length = Math.hypot(dx, dy);
      if (length > 1) {
        const n = Math.min(2.4, (52 * scale) / length);
        for (let i = 1; i <= 9; i++) {
          const t = i / 9;
          this.trail
            .fillStyle(0xffda75, 0.48 * (1 - t))
            .fillCircle(x - dx * t * n, y - dy * t * n, (11 - 8 * t) * scale);
        }
      }
    }
    this.lastPuck = { x, y };
    this.burstAge += delta / 1000;
    if (this.burstAge < 0.68) {
      const t = this.burstAge / 0.68;
      const won = this.match.scorer === 'player';
      for (let i = 0; i < 25; i++) {
        const angle = (i * Math.PI) / 24;
        const radius = (65 + ((i * 37) % 113)) * scale * (2 * t - t * t);
        this.flash
          .fillStyle([0xffda75, 0xff9aca, 0x9cffff][i % 3], 1 - t)
          .fillCircle(
            this.layout.width / 2 + Math.cos(angle) * radius,
            rink.y + (won ? 0 : rink.height) + (won ? 1 : -1) * Math.sin(angle) * radius,
            (2 + (i % 4)) * scale,
          );
      }
    }
  }

  private movePointer(pointer: Phaser.Input.Pointer): void {
    if (this.state === 'playing' && pointer.id === this.pointerId) {
      this.target = malletTarget(
        this.draggingPad && this.layout.pad ? this.layout.pad : this.layout.rink,
        pointer,
        this.draggingPad,
      );
    }
  }

  private releasePointer(pointer: Phaser.Input.Pointer): void {
    if (pointer.id === this.pointerId) this.pointerId = null;
  }

  private activate(): void {
    if (this.state === 'playing') {
      this.pause();
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this.action.setText('Pause');
      this.message.setText('Push the puck into the blue goal.');
    } else if (this.state === 'result') {
      this.ready();
    } else if (this.state === 'save-retry') {
      this.finish();
    } else {
      const error = this.cabinet.start();
      if (error) {
        this.message.setText(error);
        return;
      }
      this.state = 'playing';
      this.showChoices();
      this.action.setText('Pause');
      this.tally.setText(
        this.cabinet.isPaid
          ? 'First to 3   ·   2 tickets per goal'
          : KEEPERS[this.step] + '   ·   First to 3',
      );
      this.message.setText('Push the puck into the blue goal.');
    }
  }

  private pause(): void {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.pointerId = null;
    this.trail.clear();
    this.flash.clear();
    this.target = { x: this.match.player.x, y: this.match.player.y };
    this.action.setText('Resume match');
    this.message.setText('Resume when you are ready.');
    this.paintMatch();
  }

  private ready(): void {
    for (const object of this.result.splice(0)) object.destroy();
    this.state = 'ready';
    this.trail.clear();
    this.flash.clear();
    this.burstAge = 1;
    this.pointerId = null;
    this.match = createPierPuckMatch(!this.cabinet.isPaid, KEEPERS[this.step]);
    this.effectsAudio.reset();
    this.showChoices();
    this.target = { x: this.match.player.x, y: this.match.player.y };
    this.paintMatch();
    this.action.setText(this.cabinet.isPaid ? this.cabinet.entry.label : 'Start practice');
    this.tally.setText(
      `${this.cabinet.isPaid ? this.cabinet.entry.balance : 'Free practice'}   ·   First to 3`,
    );
    this.message.setText(
      this.cabinet.isPaid
        ? 'Drag your star. Earn 2 tickets per goal.'
        : 'Drag your star or use WASD / arrows.',
    );
  }

  private finish(): void {
    const earned = this.match.goals.player * PIER_PUCK_TICKETS_PER_GOAL;
    const saved = this.cabinet.settle(earned);
    this.state = saved ? 'result' : 'save-retry';
    this.pointerId = null;
    this.showResult();
  }

  private showResult(): void {
    for (const object of this.result.splice(0)) object.destroy();
    const { width: w, height: h, touch } = this.layout;
    const x = w / 2,
      y = h / 2;
    const wide = Math.min(770, w - 38);
    const stacked = wide < 620;
    const high = stacked ? Math.max(490, 325 + touch * 2) : Math.max(385, 310 + touch);
    const won = this.match.winner === 'player';
    const saved = this.state === 'result';
    const earned = this.match.goals.player * PIER_PUCK_TICKETS_PER_GOAL;
    const panel = this.add.graphics().setDepth(10);
    drawEnamel(panel, x, y, wide, high, 'panel', 32);
    const label = (offset: number, value: string, size: number, name: string) => {
      const text = this.text(x, y + offset, value, size)
        .setName(`pier-puck-result-${name}`)
        .setDepth(12);
      text.setScale(Math.min(1, (wide - 36) / text.width));
      return text;
    };
    this.result.push(
      this.add.rectangle(x, y, w, h, 0x10092a, 0.74).setDepth(9).setInteractive(),
      panel,
      this.add
        .image(x, y - high / 2 + 58, won ? this.mallet.texture.key : this.keeper.texture.key)
        .setDisplaySize(118, 118)
        .setDepth(12),
      label(
        -high / 2 + 130,
        won ? 'You won Pier Puck!' : 'The Harbour Keeper wins!',
        40,
        'title',
      ).setColor('#ffe6a6'),
      label(
        -high / 2 + 187,
        `You  ${this.match.goals.player}  –  ${this.match.goals.keeper}  Harbour Keeper`,
        31,
        'score',
      ),
      label(
        -high / 2 + 237,
        !saved
          ? 'Tickets could not be saved. Try again.'
          : this.cabinet.isPaid
            ? `${earned} tickets earned`
            : 'Practice match complete',
        24,
        'tally',
      ).setColor('#a4faff'),
    );
    const buttonW = stacked ? wide - 64 : wide * 0.42;
    const bottom = y + high / 2 - 32 - touch / 2;
    this.button(
      'pier-puck-result-action',
      stacked ? x : x - wide * 0.23,
      stacked ? bottom - touch - 20 : bottom,
      buttonW,
      touch,
      saved ? 'Play again' : 'Save tickets',
      true,
      () => this.activate(),
      15,
    );
    this.button(
      'pier-puck-result-back',
      stacked ? x : x + wide * 0.23,
      bottom,
      buttonW,
      touch,
      this.cabinet.isPaid ? 'Back to Arcade' : 'Back to Games',
      false,
      () => this.leave(),
      15,
    );
  }

  private leave(): void {
    returnFromMiniGame(this, this.session);
  }

  private text(x: number, y: number, value: string, size: number): Phaser.GameObjects.Text {
    return createUiText(this, x, y, value, {
      color: '#fff1d7',
      fontSize: `${size}px`,
      fontStyle: 'bold',
    }).setOrigin(0.5);
  }
}
