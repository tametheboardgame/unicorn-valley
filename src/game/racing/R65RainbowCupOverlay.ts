import type Phaser from 'phaser';
import { NOVA_FIRST_RACE_QUEST_ID } from '../../content/r3Quests';
import { NOVA_TUTORIAL_RACE_ID } from '../../content/r3RaceIds';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import type { SaveGame } from '../save/saveSchema';
import { getNovaFirstRacePhase } from '../story/NovaFirstRaceStory';
import { RACE_HUB_CUPS, type RaceHubCup, RIDER_CUP_EVENT_IDS } from './RaceHubCups';
import { createRacePlate } from './RaceInterface';
import { getNovaRaceClue, isSunriseSprintUnlocked } from './RaceProgression';
import {
  getRainbowCupEventStates,
  isRainbowCupComplete,
  type RainbowCupEventState,
} from './RainbowCup';
import { type CupStanding, getCupTrailBestScore, getRainbowCupPoints } from './RainbowCupPoints';
import { RIDER_TRAILS } from './RiderTrialRun';

function formatBestTime(bestTimeMs: number | null): string {
  return bestTimeMs === null ? 'Not finished yet' : `Best ${(bestTimeMs / 1000).toFixed(1)}s`;
}

function createCupPodium(
  scene: Phaser.Scene,
  standings: readonly CupStanding[],
): Phaser.GameObjects.GameObject[] {
  const medallists = standings.filter(({ rank }) => rank <= 3);
  const positions = [2, 1, 3];
  const threeRanks =
    medallists.length === 3 && medallists[2].rank === 3 && medallists[1].rank === 2;
  const columns = threeRanks ? positions.map((rank) => medallists[rank - 1]) : medallists;
  const stepWidth = Math.floor(244 / columns.length);
  return columns.map(({ name, rank }, index) => {
    const x = 998 + (index - (columns.length - 1) / 2) * stepWidth;
    const height = [58, 44, 34][rank - 1];
    const colour = [0xffdc87, 0xdad9f5, 0xf3b38d][rank - 1];
    const top = 348 - height;
    const label = { fontFamily: 'system-ui, sans-serif', fontStyle: 'bold' };
    return scene.add
      .container(x, top, [
        scene.add
          .rectangle(0, height / 2, stepWidth - 5, height, colour)
          .setStrokeStyle(2, 0x78598e),
        scene.add
          .text(0, height / 2, String(rank), { ...label, color: '#493053', fontSize: '21px' })
          .setOrigin(0.5),
        scene.add
          .text(0, -13, name, { ...label, color: '#fff8ed', fontSize: '15px' })
          .setOrigin(0.5),
      ])
      .setName(`rainbow-cup-podium:${name}`);
  });
}

export function createRainbowCupOverlay(
  scene: Phaser.Scene,
  save: SaveGame,
  onRaceSelected: (courseId: string) => void,
  onClosed: () => void,
  series: RaceHubCup = 'league',
  otherCup?: { label: string; open: () => void },
): Phaser.GameObjects.Container {
  const { title, courseIds } = RACE_HUB_CUPS[series];
  const regular = getRainbowCupEventStates(save);
  const events = courseIds.flatMap<RainbowCupEventState & { bestScore: number | null }>((id) => {
    if (id === NOVA_TUTORIAL_RACE_ID) {
      const run = save.activities.racesById[id];
      const done = (run?.bestTimeMs ?? 0) > 0;
      return [
        {
          courseId: id,
          name: 'Nova’s First Run',
          icon: '🌈',
          completed: done,
          bestTimeMs: run?.bestTimeMs ?? null,
          bestScore: null,
          unlocked:
            !done &&
            getNovaFirstRacePhase(save.quests.byQuestId[NOVA_FIRST_RACE_QUEST_ID]) ===
              'ready-to-race',
          clue: getNovaRaceClue(save),
        },
      ];
    }
    if (id === RIDER_CUP_EVENT_IDS.meadow || id === RIDER_CUP_EVENT_IDS.crystal) {
      const trail = id === RIDER_CUP_EVENT_IDS.meadow ? 'meadow' : 'crystal';
      const bestScore = getCupTrailBestScore(save, trail);
      return [
        {
          courseId: id,
          name: RIDER_TRAILS[trail].title,
          icon: '✦',
          completed: bestScore !== null,
          bestTimeMs: null,
          bestScore,
          unlocked: trail === 'crystal' || isSunriseSprintUnlocked(save),
          clue: getNovaRaceClue(save),
        },
      ];
    }
    const event = regular.find(({ courseId }) => courseId === id);
    return event ? [{ ...event, bestScore: null }] : [];
  });
  const isLeague = series === 'league';
  const standingsName = isLeague ? 'League' : 'Cup';
  const { stageCount, scoredCourseIds, complete, standings } = getRainbowCupPoints(save, series);
  const won = complete && standings.some(({ name, rank }) => name === 'You' && rank === 1);
  const children: Phaser.GameObjects.GameObject[] = [];
  const hitTargets: Phaser.GameObjects.Zone[] = [];
  const addHitTarget = (
    name: string,
    x: number,
    y: number,
    width: number,
    activate: () => void,
  ): void => {
    const target = scene.add
      .zone(x, y, width, 50)
      .setName(name)
      .setScrollFactor(0)
      .setDepth(20_501)
      .setInteractive({ useHandCursor: true });
    target.on('pointerdown', activate);
    hitTargets.push(target);
  };
  const raceButtons: { courseId: string; focus: Phaser.GameObjects.Graphics }[] = [];

  children.push(
    createRacePlate(scene, GAME_WIDTH / 2, GAME_HEIGHT / 2, 1110, 635, 'pearl', 34),
    scene.add
      .text(GAME_WIDTH / 2, 82, complete ? `🏆 ${title} Complete!` : `🏆 ${title}`, {
        color: '#634d70',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '31px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5),
    scene.add
      .text(
        GAME_WIDTH / 2,
        122,
        complete
          ? won
            ? `You won the ${title} trophy!`
            : 'All results are in. You can race again to improve your score.'
          : isLeague
            ? 'Five races across the valley. Start here to score League points.'
            : `${stageCount} of ${events.length} events scored. Your best result counts.`,
        {
          color: '#755e7d',
          fontFamily: 'system-ui, sans-serif',
          fontSize: '16px',
          fontStyle: 'bold',
        },
      )
      .setOrigin(0.5),
  );

  children.push(createRacePlate(scene, 998, 350, 300, 355, 'plum', 28));
  children.push(
    scene.add
      .text(998, 209, complete ? `${standingsName} podium` : `${standingsName} standings`, {
        fontFamily: 'system-ui, sans-serif',
        color: '#fff8ed',
        fontSize: '25px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5),
  );
  if (complete) {
    children.push(...createCupPodium(scene, standings));
  } else {
    children.push(
      scene.add
        .text(
          998,
          244,
          `${stageCount} of ${events.length} ${isLeague ? 'races' : 'events'} scored`,
          {
            fontFamily: 'system-ui, sans-serif',
            color: '#e9d0f5',
            fontSize: '15px',
          },
        )
        .setOrigin(0.5),
    );
  }
  standings.forEach(({ name, points, rank }, index) => {
    const y = complete ? 383 + index * 35 : 285 + index * 47;
    const rankLabel = stageCount ? `${rank}.` : '–';
    children.push(
      createRacePlate(
        scene,
        998,
        y,
        252,
        complete ? 30 : 36,
        name === 'You' ? 'purple' : 'plum',
        16,
      ),
      scene.add
        .text(891, y, `${rankLabel}  ${name}`, {
          color: '#fff8ed',
          fontFamily: 'system-ui, sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
        })
        .setName(`rainbow-cup-points:${name}`)
        .setOrigin(0, 0.5),
      scene.add
        .text(1105, y, `${points} pts`, {
          color: '#ffe5a6',
          fontFamily: 'system-ui, sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
        })
        .setName(`rainbow-cup-score:${name}`)
        .setOrigin(1, 0.5),
    );
  });
  if (!complete) {
    children.push(
      scene.add
        .text(998, 496, isLeague ? 'Best League finish counts' : 'Best result counts per event', {
          fontFamily: 'system-ui, sans-serif',
          color: '#e9d0f5',
          fontSize: '13px',
        })
        .setOrigin(0.5),
    );
  }

  events.forEach((event, index) => {
    const y = 185 + index * 78;
    const scored = isLeague ? scoredCourseIds.includes(event.courseId) : event.completed;
    const row = createRacePlate(scene, 468, y, 680, 64, scored ? 'gold' : 'pearl', 22);
    const trail =
      event.courseId === RIDER_CUP_EVENT_IDS.meadow ||
      event.courseId === RIDER_CUP_EVENT_IDS.crystal;
    const status =
      isLeague && !scored && event.completed
        ? `${formatBestTime(event.bestTimeMs)} • No League result yet`
        : event.completed
          ? event.bestScore === null
            ? `✓ ${formatBestTime(event.bestTimeMs)}`
            : `✓ Best ${event.bestScore} / ${RIDER_TRAILS[series === 'crystal' ? 'crystal' : 'meadow'].sparkles.length} sparkles`
          : event.unlocked
            ? trail
              ? 'Ready • Each sparkle is worth 1 point'
              : isLeague
                ? 'Ready to score'
                : 'Ready to race'
            : `🔒 ${event.clue}`;
    const text = scene.add
      .text(149, y, `${event.icon}  ${event.name}\n${status}`, {
        color: event.unlocked ? '#5d4c68' : '#8a808e',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        lineSpacing: 4,
        wordWrap: { width: 520 },
      })
      .setOrigin(0, 0.5)
      .setName(`rainbow-cup-status:${event.courseId}`);
    children.push(row, text);

    if (!event.unlocked) {
      return;
    }
    const buttonX = 716;
    const button = createRacePlate(scene, buttonX, y, 156, 47, 'gold', 21);
    const focus = scene.add.graphics();
    focus.lineStyle(3, 0x6f427c, 1).strokeRoundedRect(-78, -23.5, 156, 47, 21);
    button.add(focus);
    const buttonLabel = scene.add
      .text(
        buttonX,
        y,
        scored ? 'Race again' : isLeague ? 'Race for points' : trail ? 'Ride trail' : 'Race',
        {
          color: '#5c4668',
          fontFamily: 'system-ui, sans-serif',
          fontSize: '16px',
          fontStyle: 'bold',
        },
      )
      .setOrigin(0.5);
    addHitTarget(`rainbow-cup-race:${event.courseId}`, buttonX, y, 156, () =>
      onRaceSelected(event.courseId),
    );
    raceButtons.push({ courseId: event.courseId, focus });
    children.push(button, buttonLabel);
  });

  if (isLeague && isRainbowCupComplete(save)) {
    children.push(
      scene.add
        .text(GAME_WIDTH / 2, 586, '🎏 Valley race pennant earned for your Cottage', {
          color: '#765368',
          fontFamily: 'system-ui, sans-serif',
          fontSize: '16px',
          fontStyle: 'bold',
        })
        .setOrigin(0.5),
    );
  }

  const close = createRacePlate(scene, GAME_WIDTH / 2, 645, 148, 50, 'purple', 22);
  const closeLabel = scene.add
    .text(GAME_WIDTH / 2, 645, 'Close', {
      color: '#fff8ed',
      fontFamily: 'system-ui, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
    })
    .setOrigin(0.5);
  const keyboardHint = scene.add
    .text(
      GAME_WIDTH / 2,
      608,
      `↑ / ↓ Choose an event    Enter Start    Esc Close${otherCup ? '    C Switch board' : ''}`,
      {
        color: '#755e7d',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '15px',
      },
    )
    .setOrigin(0.5);
  children.push(close, closeLabel, keyboardHint);

  if (otherCup) {
    children.push(
      createRacePlate(scene, 255, 645, 248, 50, 'purple', 22),
      scene.add
        .text(255, 645, otherCup.label, {
          color: '#fff8ed',
          fontFamily: 'system-ui, sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
        })
        .setOrigin(0.5),
    );
    addHitTarget('rainbow-cup-switch', 255, 645, 248, otherCup.open);
  }

  const container = scene.add
    .container(0, 0, children)
    .setName('r6.5-wp12-rainbow-cup-overlay')
    .setScrollFactor(0)
    .setDepth(20_500);
  const closeBoard = (): void => {
    container.destroy(true);
    onClosed();
  };
  let selected = 0;
  const highlightSelection = (): void => {
    raceButtons.forEach(({ focus }, index) => {
      focus.setVisible(index === selected);
    });
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    const switchCup = event.code === 'KeyC' && otherCup;
    if (!switchCup && !['ArrowUp', 'ArrowDown', 'Enter', 'Escape'].includes(event.code)) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.repeat) return;

    if (switchCup) {
      switchCup.open();
      return;
    }
    if (event.code === 'Escape') {
      closeBoard();
      return;
    }
    if (event.code === 'Enter') {
      const race = raceButtons[selected];
      if (race) onRaceSelected(race.courseId);
      return;
    }
    const direction = event.code === 'ArrowDown' ? 1 : -1;
    if (raceButtons.length === 0) return;
    selected = (selected + direction + raceButtons.length) % raceButtons.length;
    highlightSelection();
  };

  highlightSelection();
  addHitTarget('rainbow-cup-close', GAME_WIDTH / 2, 645, 148, closeBoard);
  globalThis.addEventListener?.('keydown', onKeyDown, true);
  container.once('destroy', () => {
    globalThis.removeEventListener?.('keydown', onKeyDown, true);
    for (const target of hitTargets) target.destroy();
  });
  return container;
}
