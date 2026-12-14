import { greens } from './MoonbeamCourse';

export const strokeLimit = 8;
export const playerCounts = Array.from({ length: 9 }, (_, i) => i + 2);
export class MoonbeamMatch {
  readonly cards: number[][];
  private turns = 0;
  constructor(readonly count = 2) {
    if (!playerCounts.includes(count)) throw new RangeError('Choose 2 to 10 players');
    this.cards = Array.from({ length: count }, () => []);
  }
  get player() {
    return this.turns % this.count;
  }
  get hole() {
    return Math.floor(this.turns / this.count);
  }
  get finished() {
    return this.hole === greens.length;
  }
  total(player: number) {
    return this.cards[player].reduce((sum, value) => sum + value, 0);
  }
  record(strokes: number) {
    if (this.finished || !Number.isInteger(strokes) || strokes < 1 || strokes > strokeLimit)
      throw new Error('Invalid golf turn');
    this.cards[this.player].push(strokes);
    this.turns++;
  }
  get winners() {
    if (!this.finished) return [];
    const totals = this.cards.map((_, i) => this.total(i));
    const lowest = Math.min(...totals);
    return totals.flatMap((score, i) => (score === lowest ? [i + 1] : []));
  }
  get result() {
    const winners = this.winners;
    if (!winners.length) return '';
    return winners.length === 1 ? `Player ${winners[0]} wins!` : 'It’s a tie!';
  }
}
