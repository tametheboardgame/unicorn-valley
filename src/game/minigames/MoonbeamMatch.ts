import { greens } from './MoonbeamCourse';

export const strokeLimit = 8;
export class MoonbeamMatch {
  readonly cards: [number[], number[]] = [[], []];
  get player(): 0 | 1 {
    return this.cards[0].length === this.cards[1].length ? 0 : 1;
  }
  get hole() {
    return this.cards[1].length;
  }
  get finished() {
    return this.hole === greens.length;
  }
  total(player: 0 | 1) {
    return this.cards[player].reduce((sum, value) => sum + value, 0);
  }
  record(strokes: number) {
    if (this.finished || !Number.isInteger(strokes) || strokes < 1 || strokes > strokeLimit)
      throw new Error('Invalid golf turn');
    this.cards[this.player].push(strokes);
  }
  get result() {
    if (!this.finished) return '';
    const difference = this.total(0) - this.total(1);
    return difference === 0 ? 'It’s a tie!' : difference < 0 ? 'Player 1 wins!' : 'Player 2 wins!';
  }
}
