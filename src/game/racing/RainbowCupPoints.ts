import type Phaser from 'phaser';
import { RAINBOW_RUN_NPC_RACERS, type RaceStanding } from './RaceCompetition';
import { REGULAR_RACE_COURSE_IDS } from './RaceCourse';
import type { RaceHubCup } from './RaceHubCups';

const POINTS_BY_PLACE = [5, 3, 2, 1] as const;
const CUP_RACERS = [{ id: 'player', name: 'You' }, ...RAINBOW_RUN_NPC_RACERS];

export class RainbowCupPoints {
  private readonly stages = new Map<string, readonly RaceStanding[]>();

  public stageCount(courseIds: readonly string[]): number {
    return courseIds.filter((id) => this.stages.has(id)).length;
  }

  public record(courseId: string, order: readonly RaceStanding[]): void {
    if (
      !REGULAR_RACE_COURSE_IDS.some((id) => id === courseId) ||
      order.length !== CUP_RACERS.length ||
      !CUP_RACERS.every((racer) => order.some(({ id }) => id === racer.id))
    ) {
      return;
    }
    this.stages.set(courseId, order);
  }

  public standings(
    courseIds: readonly string[],
  ): readonly { name: string; points: number; rank: number }[] {
    const ranked = CUP_RACERS.map(({ id, name }) => {
      let points = 0;
      for (const courseId of courseIds) {
        const finish = this.stages.get(courseId)?.find((racer) => racer.id === id);
        if (finish) points += POINTS_BY_PLACE[finish.place - 1] ?? 0;
      }
      return { name, points };
    }).sort((a, b) => b.points - a.points);
    return ranked.map((racer) => ({
      ...racer,
      rank: ranked.findIndex(({ points }) => points === racer.points) + 1,
    }));
  }
}

const byGame = new WeakMap<Phaser.Game, Map<RaceHubCup, RainbowCupPoints>>();

export function getRainbowCupPoints(game: Phaser.Game, series: RaceHubCup): RainbowCupPoints {
  let scores = byGame.get(game);
  if (!scores) {
    scores = new Map();
    byGame.set(game, scores);
  }
  const existing = scores.get(series);
  if (existing) return existing;
  const cup = new RainbowCupPoints();
  scores.set(series, cup);
  return cup;
}
