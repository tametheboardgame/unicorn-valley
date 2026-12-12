import Phaser from 'phaser';
import { ArcadeCabinetRound } from '../minigames/ArcadeCabinetRound';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { returnFromMiniGame } from '../minigames/MiniGameLauncher';
import { type MiniGameSession, readMiniGameSession } from '../minigames/MiniGameSession';
import {
  REEL_COUNT,
  REEL_SYMBOLS,
  matchingReelRows,
  reelFrame,
  reelWindow,
} from '../minigames/StarlightReelsRules';
import { defineSceneContract } from '../scenes/SceneCompositionContract';
import {
  type ConfirmationButtonPresentation,
  createConfirmationButton,
} from '../ui/ConfirmationModalStyle';
import { createUiText } from '../ui/UiPrimitives';

export const STARLIGHT_REELS_CONTRACT = defineSceneContract({
  key: 'StarlightReelsScene',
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

const SYMBOL_COLOURS = ['#ffd982', '#dfcff7', '#ffbdc7', '#9ce7d5'];
const SYMBOL_MARKS = ['✦', '☾', '◒', '◈'];
type ReelCell = { mark: Phaser.GameObjects.Text; name: Phaser.GameObjects.Text };
const REEL_STEP = 262;
const ROW_TOP = 235;
const ROW_HEIGHT = 87;

export class StarlightReelsScene extends Phaser.Scene {
  private session!: MiniGameSession;
  private cabinet!: ArcadeCabinetRound;
  private reels: ReelCell[][] = [];
  private stopped: (readonly number[])[] = [];
  private elapsed = 0;
  private state: 'ready' | 'spinning' | 'result' | 'save-retry' = 'ready';
  private action!: ConfirmationButtonPresentation;
  private status!: Phaser.GameObjects.Text;
  private tally!: Phaser.GameObjects.Text;
  private activeFrame!: Phaser.GameObjects.Graphics;

  public constructor() {
    super(STARLIGHT_REELS_CONTRACT.key);
  }

  public create(data: unknown): void {
    const session = readMiniGameSession(data);
    if (!session || session.gameId !== MINI_GAME_IDS.starlightReels) {
      this.scene.start('TitleScene');
      return;
    }
    this.session = session;
    this.cabinet = new ArcadeCabinetRound(session);
    this.createCabinet();
    this.ready();
    const keyboard = this.input.keyboard;
    keyboard?.on('keydown-SPACE', this.onActionKey, this);
    keyboard?.on('keydown-ENTER', this.onActionKey, this);
    keyboard?.on('keydown-ESC', this.leave, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      keyboard?.off('keydown-SPACE', this.onActionKey, this);
      keyboard?.off('keydown-ENTER', this.onActionKey, this);
      keyboard?.off('keydown-ESC', this.leave, this);
    });
  }

  public update(_time: number, delta: number): void {
    if (this.state !== 'spinning') return;
    this.elapsed += delta;
    this.paintReels();
  }

  private createCabinet(): void {
    this.cameras.main.setBackgroundColor('#302541');
    const art = this.add.graphics();
    art.fillStyle(0x9b6d97).fillRoundedRect(157, 152, 966, 425, 60);
    art.fillStyle(0xffd28f).fillRoundedRect(173, 165, 934, 396, 52);
    art.fillStyle(0x614977).fillRoundedRect(185, 178, 910, 368, 45);
    art.fillStyle(0x49385c).fillRoundedRect(218, 208, 844, 298, 34);
    this.text(640, 59, 'Starlight Reels', 45);
    this.text(640, 109, 'Stop the reels to match three symbols across any row.', 24);

    this.reels = Array.from({ length: REEL_COUNT }, (_, index) => {
      const x = 378 + REEL_STEP * index;
      art.fillStyle(0xffdea3).fillRoundedRect(x - 105, ROW_TOP - 10, 210, 278, 23);
      art.fillStyle(0x272234).fillRoundedRect(x - 98, ROW_TOP, 196, 255, 12);
      for (let row = 1; row < REEL_COUNT; row++) {
        const y = ROW_TOP + row * ROW_HEIGHT - 3;
        art.lineStyle(2, 0x68536d).lineBetween(x - 94, y, x + 94, y);
      }
      return Array.from({ length: REEL_COUNT + 2 }, (_, slot) => {
        const row = slot - 1;
        const y = ROW_TOP + row * ROW_HEIGHT + 41;
        return {
          mark: this.text(x - 49, y, '', 54),
          name: this.text(x + 27, y, '', 22).setName(
            row === 1 ? `starlight-reel:${index}` : `starlight-reel:${index}:${row}`,
          ),
        };
      });
    });
    this.activeFrame = this.add.graphics();
    this.tally = this.text(640, 593, '', 22).setName('starlight-reels-tally');
    this.status = this.text(640, 529, '', 21).setName('starlight-reels-status');
    this.action = createConfirmationButton(this, {
      name: 'starlight-reels-action',
      x: 640,
      y: 654,
      width: 286,
      height: 55,
      depth: 3,
      label: '',
      variant: 'primary',
      onActivate: () => this.activate(),
    });
    createConfirmationButton(this, {
      name: 'starlight-reels-back',
      x: 1120,
      y: 65,
      width: 255,
      height: 55,
      depth: 3,
      label: this.cabinet.isPaid ? 'Back to Arcade' : 'Back to Games',
      variant: 'secondary',
      onActivate: () => this.leave(),
    });
  }

  private ready(): void {
    this.state = 'ready';
    this.elapsed = 0;
    this.stopped = [];
    this.activeFrame.clear();
    this.paintReels();
    const unit = this.cabinet.isPaid ? 'ticket' : 'point';
    this.status.setText(`Matching row +2 ${unit}s. Match all three rows for +6.`);
    this.tally.setText(this.cabinet.isPaid ? this.cabinet.entry.balance : 'Practice round');
    this.action.label.setText(this.cabinet.isPaid ? this.cabinet.entry.label : 'Spin reels');
  }

  private onActionKey(event: KeyboardEvent): void {
    if (!event.repeat) this.activate();
  }

  private activate(): void {
    switch (this.state) {
      case 'ready': {
        const error = this.cabinet.start();
        if (error) {
          this.tally.setText(error);
          return;
        }
        this.state = 'spinning';
        this.showStopAction();
        return;
      }
      case 'spinning':
        this.stopped.push(reelWindow(this.elapsed, this.stopped.length));
        this.paintReels();
        if (this.stopped.length === REEL_COUNT) this.finish();
        else this.showStopAction();
        return;
      case 'result':
        this.ready();
        return;
      case 'save-retry':
        this.finish();
    }
  }

  private showStopAction(): void {
    const next = this.stopped.length + 1;
    this.activeFrame
      .clear()
      .lineStyle(5, 0x98eddd)
      .strokeRoundedRect(268 + REEL_STEP * (next - 1), ROW_TOP - 15, 220, 287, 27);
    this.tally.setText(`Reel ${next} of ${REEL_COUNT}`);
    this.action.label.setText(`Stop reel ${next}`);
  }

  private paintReels(): void {
    this.reels.forEach((cells, index) => {
      const frozen = this.stopped[index];
      const frame = frozen
        ? { symbols: [null, ...frozen, null], offset: 0 }
        : reelFrame(this.elapsed, index);
      cells.forEach(({ mark, name }, slot) => {
        const symbol = frame.symbols[slot];
        const y = ROW_TOP + (slot - 1 - frame.offset) * ROW_HEIGHT + 41;
        const edge = Math.min(y - ROW_TOP, ROW_TOP + ROW_HEIGHT * REEL_COUNT - y);
        const alpha = symbol === null ? 0 : Phaser.Math.Clamp((edge - 9) / 28, 0, 1);
        mark
          .setY(y)
          .setAlpha(alpha)
          .setVisible(alpha > 0);
        name
          .setY(y)
          .setAlpha(alpha)
          .setVisible(alpha > 0);
        if (symbol === null) return;
        if (name.text === REEL_SYMBOLS[symbol]) return;
        mark.setText(SYMBOL_MARKS[symbol]).setColor(SYMBOL_COLOURS[symbol]);
        name.setText(REEL_SYMBOLS[symbol]);
      });
    });
  }

  private finish(): void {
    const rows = matchingReelRows(this.stopped);
    const score = rows.length * 2;
    const saved = this.cabinet.settle(score);
    this.state = saved ? 'result' : 'save-retry';
    this.activeFrame.clear();
    const unit = this.cabinet.isPaid ? 'ticket' : 'point';
    for (const row of rows) {
      this.activeFrame
        .lineStyle(5, 0x98eddd)
        .strokeRoundedRect(268, ROW_TOP - 3 + row * ROW_HEIGHT, 744, ROW_HEIGHT - 1, 14);
    }
    this.status.setText(rows.length ? `Matched ${rows.length} of 3 rows!` : 'Round complete');
    this.tally.setText(
      saved ? `${score} ${unit}${score === 1 ? '' : 's'} earned` : 'Tickets could not be saved.',
    );
    this.action.label.setText(saved ? 'Play again' : 'Save tickets');
  }

  private leave(): void {
    returnFromMiniGame(this, this.session);
  }

  private text(x: number, y: number, value: string, size: number): Phaser.GameObjects.Text {
    return createUiText(this, x, y, value, {
      color: '#fff0d5',
      fontSize: `${size}px`,
      fontStyle: 'bold',
    }).setOrigin(0.5);
  }
}
