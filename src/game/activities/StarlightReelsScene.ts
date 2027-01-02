import Phaser from 'phaser';
import { playActivitySfx } from '../audio/ActivityAudio';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import {
  getReelCabinet,
  matchingReelRows,
  practiceReelGuide,
  REEL_COUNT,
  REEL_SYMBOLS,
  reelFrame,
  reelWindow,
} from '../minigames/StarlightReelsRules';
import { type Brush, box, dot, gradient, line, night } from './ArcadeArt';
import { ArcadeChallengeScene, arcadeChallengeContract } from './ArcadeChallengeScene';
import { border, highlightReelRows, reelSymbol } from './CabinetArt';
export const STARLIGHT_REELS_CONTRACT = arcadeChallengeContract('StarlightReelsScene');
type Cell = { mark: Phaser.GameObjects.Image; name: Phaser.GameObjects.Text };
export class StarlightReelsScene extends ArcadeChallengeScene {
  private difficulty = getReelCabinet();
  private cells: Cell[][] = [];
  private stopped: (readonly number[])[] = [];
  private elapsed = 0;
  private frame!: Phaser.GameObjects.Graphics;
  public constructor() {
    super(STARLIGHT_REELS_CONTRACT.key, {
      id: MINI_GAME_IDS.starlightReels,
      title: 'Starlight Reels',
      primaryDirection: 'down',
      startLabel: 'Spin reels',
      inlineResult: true,
      gameplayAudio: true,
      accent: 0xec79b1,
      introduction: 'Match three across. Each matching row scores 2.',
      instructions: 'Tap Stop or press S to match three across.',
    });
  }
  protected override prepare() {
    this.difficulty = getReelCabinet(this.session.variantId);
  }
  protected override get title() {
    return `Starlight Reels · ${this.difficulty.level}`;
  }
  private get windows() {
    const { cx, cy, bw, bh, tall } = this.view;
    const w = Math.min(bw - 90, bh * 2.18),
      h = Math.min(bh - 74, w * (tall ? 1.26 : 0.67));
    const cw = w / 3,
      ch = h / 3;
    return { h, w, cw, ch, top: cy - h / 2, col: (i: number) => cx + (i - 1) * cw };
  }
  protected override backdrop(c: Brush) {
    const { h, w, cw, ch, top, col } = this.windows;
    const tone = '#' + this.difficulty.colour.toString(16);
    night(c, this.view, tone);
    border(c, this.view.cx - w / 2 - 21, top - 20, w + 42, h + 40, tone);
    for (let i = 0; i < 3; i++) {
      const x = col(i) - cw / 2;
      box(c, x + 5, top - 5, cw - 10, h + 10, 19, '#ffc979');
      box(c, x + 9, top, cw - 18, h, 17, gradient(c, top, h, '#171234', '#483977', '#171234'));
      for (let j = 1; j < 3; j++)
        line(c, x + 13, top + j * ch, x + cw - 13, top + j * ch, '#c9baff55', 2);
      for (let j = 0; j < 8; j++)
        for (const y of [top - 13, top + h + 13])
          dot(c, x + (cw * (j + 0.5)) / 8, y, 3, j % 2 ? '#ffdf9c' : '#fffade');
    }
  }
  protected createBoard() {
    const { cw, ch, col } = this.windows;
    const key = this.atlas('icons', 4, reelSymbol);
    this.frame = this.add.graphics().setDepth(3);
    this.cells = Array.from({ length: 3 }, (_, i) =>
      Array.from({ length: 5 }, (_, slot) => {
        const vertical = this.view.tall;
        const x = col(i),
          icon = Math.min(cw * 0.48, ch * 0.88);
        const name = this.text(
          x + (vertical ? 0 : cw * 0.182),
          0,
          '',
          Math.min(cw * (vertical ? 0.15 : 0.095), ch * 0.25, 31),
        ).setName(slot === 2 ? `starlight-reel:${i}` : `starlight-reel:${i}:${slot - 1}`);
        const mark = this.add
          .image(x - (vertical ? 0 : cw * 0.233), 0, key, '0')
          .setDisplaySize(icon, icon);
        return { mark, name };
      }),
    );
  }
  protected resetGame() {
    this.elapsed = 0;
    this.stopped = [];
    this.repaint();
  }
  protected startGame() {
    this.next();
  }
  private next() {
    const i = this.stopped.length + 1;
    this.tally.setText(`Reel ${i} of 3`);
    if (!this.isPaid) {
      const noPair =
        i === 3 && !this.stopped[0].some((symbol, row) => symbol === this.stopped[1][row]);
      const help =
        i === 1
          ? 'Stop the first reel to pick your rows.'
          : noPair
            ? 'No pair this time. Stop to finish.'
            : this.difficulty.variantId === 'easy'
              ? 'Stop when a row lights up.'
              : this.difficulty.variantId === 'medium' && i === 3
                ? 'Match the outlined pairs.'
                : 'Match a symbol in the same row.';
      this.status.setText(help);
    }
    this.action.label.setText(`Stop reel ${i}`);
    this.repaint();
  }
  protected onAction() {
    this.stopped.push(reelWindow(this.elapsed, this.stopped.length, this.difficulty.stepMs));
    if (this.stopped.length < REEL_COUNT) {
      playActivitySfx('mechanical-spin');
      this.next();
      return;
    }
    const n = matchingReelRows(this.stopped).length;
    if (!n) playActivitySfx('mechanical-spin');
    this.finish(
      n * 2,
      n ? `Matched ${n} of 3 rows!` : 'No rows matched. Line up three across.',
      `${n * 2} ${this.isPaid ? 'tickets' : 'points'} earned`,
    );
    this.repaint();
  }
  public update(_time: number, delta: number) {
    if (this.phase === 'playing') {
      this.elapsed += delta;
      this.repaint();
    }
  }
  protected repaint() {
    const { cw, ch, col, top, h, w } = this.windows;
    for (const [i, cells] of this.cells.entries()) {
      const locked = this.stopped[i];
      const roll = locked
        ? { symbols: [null, ...locked, null], offset: 0 }
        : reelFrame(this.elapsed, i, this.difficulty.stepMs);
      cells.forEach(({ name, mark }, slot) => {
        const symbol = roll.symbols[slot],
          y = top + (slot - 0.5 - (this.reduced ? 0 : roll.offset)) * ch;
        const edge = Math.min(y - top, top + h - y);
        const alpha = symbol === null ? 0 : Phaser.Math.Clamp((edge / ch - 0.21) / 0.24, 0, 1);
        const textAlpha = this.view.tall
          ? alpha * Phaser.Math.Clamp(((top + h - y) / ch - 0.35) / 0.12, 0, 1)
          : alpha;
        name
          .setVisible(textAlpha > 0)
          .setY(y + (this.view.tall ? ch * 0.29 : 0))
          .setAlpha(textAlpha);
        mark
          .setVisible(alpha > 0)
          .setY(y - (this.view.tall ? ch * 0.06 : 0))
          .setAlpha(alpha);
        if (symbol !== null && name.text !== REEL_SYMBOLS[symbol]) {
          this.fitLabel(name.setText(REEL_SYMBOLS[symbol]), cw * (this.view.tall ? 0.78 : 0.46));
          mark.setFrame(String(symbol));
        }
      });
    }
    const a = this.frame.clear();
    if (this.phase === 'playing' || this.phase === 'paused') {
      const x = col(this.stopped.length);
      if (!this.isPaid) {
        const live = reelWindow(this.elapsed, this.stopped.length, this.difficulty.stepMs);
        const rows = practiceReelGuide(this.difficulty.variantId, this.stopped, live);
        const span =
          this.difficulty.variantId === 'easy' ? this.stopped.length + 1 : this.stopped.length;
        highlightReelRows(a, rows, col(0) - cw / 2, top, span, cw, ch);
      }
      a.lineStyle(6, 0x76ffeb).strokeRoundedRect(x - cw / 2 + 3, top - 6, cw - 6, h + 12, 19);
      a.fillStyle(0x9efff3).fillTriangle(x - 17, top - 16, x + 17, top - 16, x, top + 6);
    }
    for (const row of matchingReelRows(this.stopped)) {
      const y = top + row * ch;
      a.fillStyle(0xffdc71, 0.14)
        .fillRoundedRect(this.view.cx - w / 2, y, w, ch, 17)
        .lineStyle(6, 0xffe78c)
        .strokeRoundedRect(this.view.cx - w / 2, y, w, ch, 17);
    }
  }
}
