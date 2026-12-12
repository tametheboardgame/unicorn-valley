import Phaser from 'phaser';
import { ArcadeCabinetRound } from '../minigames/ArcadeCabinetRound';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { returnFromMiniGame } from '../minigames/MiniGameLauncher';
import { type MiniGameSession, readMiniGameSession } from '../minigames/MiniGameSession';
import {
  REEL_COUNT,
  REEL_SYMBOLS,
  reelSymbolIndex,
  scoreStarlightReels,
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
type Reel = { mark: Phaser.GameObjects.Text; name: Phaser.GameObjects.Text };

export class StarlightReelsScene extends Phaser.Scene {
  private session!: MiniGameSession;
  private cabinet!: ArcadeCabinetRound;
  private reels: Reel[] = [];
  private stopped: number[] = [];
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
    this.text(640, 109, 'Stop each reel when the star lights up.', 24);

    this.reels = Array.from({ length: REEL_COUNT }, (_, index) => {
      const x = 378 + 262 * index;
      art.fillStyle(0xffdea3).fillRoundedRect(x - 105, 246, 210, 204, 23);
      art.fillStyle(0x272234).fillRoundedRect(x - 98, 253, 196, 190, 18);
      art.lineStyle(2, 0x866a8b).lineBetween(x - 82, 393, x + 82, 393);
      return {
        mark: this.text(x, 332, '', 108),
        name: this.text(x, 419, '', 22).setName(`starlight-reel:${index}`),
      };
    });
    this.activeFrame = this.add.graphics();
    this.tally = this.text(640, 593, '', 22).setName('starlight-reels-tally');
    this.status = this.text(640, 519, '', 21).setName('starlight-reels-status');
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
    this.status.setText(`1 ${unit} per star. Three stars earn 6 ${unit}s.`);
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
        this.stopped.push(reelSymbolIndex(this.elapsed, this.stopped.length));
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
      .strokeRoundedRect(268 + 262 * (next - 1), 241, 220, 214, 27);
    this.tally.setText(`Reel ${next} of ${REEL_COUNT}`);
    this.action.label.setText(`Stop reel ${next}`);
  }

  private paintReels(): void {
    this.reels.forEach(({ mark, name }, index) => {
      const symbol = this.stopped[index] ?? reelSymbolIndex(this.elapsed, index);
      mark.setText(SYMBOL_MARKS[symbol]).setColor(SYMBOL_COLOURS[symbol]);
      name.setText(REEL_SYMBOLS[symbol]).setAlpha(this.stopped.length === index ? 1 : 0.83);
    });
  }

  private finish(): void {
    const score = scoreStarlightReels(this.stopped);
    const saved = this.cabinet.settle(score);
    this.state = saved ? 'result' : 'save-retry';
    this.activeFrame.clear();
    const unit = this.cabinet.isPaid ? 'ticket' : 'point';
    this.status.setText(saved && score === 6 ? 'Three stars!' : 'Round complete');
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
