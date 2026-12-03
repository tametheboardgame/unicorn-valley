import type Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import type { SaveGame } from '../save/saveSchema';
import { getRainbowCupEventStates, isRainbowCupComplete } from './RainbowCup';
import { getRainbowCupPoints } from './RainbowCupPoints';
import { RACE_HUB_CUPS, type RaceHubCup } from './RaceHubCups';
import { createRacePlate } from './RaceInterface';

function formatBestTime(bestTimeMs: number | null): string {
  return bestTimeMs === null ? 'Not finished yet' : `Best ${(bestTimeMs / 1000).toFixed(1)}s`;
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
  const events = getRainbowCupEventStates(save).filter(({ courseId }) =>
    courseIds.some((id) => id === courseId),
  );
  const complete =
    series === 'league' ? isRainbowCupComplete(save) : events.every(({ completed }) => completed);
  const finishCount = events.filter((event) => event.completed).length;
  const cupPoints = getRainbowCupPoints(scene.game, series);
  const scoredCount = cupPoints.stageCount(courseIds);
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
  const raceButtons: { courseId: string; button: Phaser.GameObjects.Rectangle }[] = [];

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
          ? 'You finished every course in this Cup. Every finish counted.'
          : `${finishCount} of ${events.length} finished. Every finish counts.`,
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
      .text(998, 209, 'Cup standings', {
        color: '#fff8ed',
        fontSize: '25px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5),
    scene.add
      .text(998, 244, `${scoredCount} of ${events.length} races scored this visit`, {
        color: '#e9d0f5',
        fontSize: '15px',
      })
      .setOrigin(0.5),
  );
  cupPoints.standings(courseIds).forEach(({ name, points, rank }, index) => {
    const y = 285 + index * 47;
    const rankLabel = scoredCount ? `${rank}.` : '–';
    children.push(
      createRacePlate(scene, 998, y, 252, 36, name === 'You' ? 'purple' : 'plum', 16),
      scene.add
        .text(891, y, `${rankLabel}  ${name}`, {
          color: '#fff8ed',
          fontSize: '18px',
          fontStyle: 'bold',
        })
        .setName(`rainbow-cup-points:${name}`)
        .setOrigin(0, 0.5),
      scene.add
        .text(1105, y, `${points} pts`, {
          color: '#ffe5a6',
          fontSize: '18px',
          fontStyle: 'bold',
        })
        .setName(`rainbow-cup-score:${name}`)
        .setOrigin(1, 0.5),
    );
  });
  children.push(
    scene.add
      .text(998, 496, 'Latest Cup finish counts per course', {
        color: '#e9d0f5',
        fontSize: '13px',
      })
      .setOrigin(0.5),
  );

  events.forEach((event, index) => {
    const y = 185 + index * 78;
    const row = scene.add.container(468, y, [
      createRacePlate(scene, 0, 0, 680, 64, event.completed ? 'gold' : 'pearl', 22),
    ]);
    const status = event.completed
      ? `✓ ${formatBestTime(event.bestTimeMs)}`
      : event.unlocked
        ? `Ready • ${formatBestTime(event.bestTimeMs)}`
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
    const button = scene.add
      .rectangle(buttonX, y, 156, 50, 0xffefb7, 1)
      .setStrokeStyle(2, 0xb58bc0, 1);
    const buttonLabel = scene.add
      .text(buttonX, y, event.completed ? 'Race again' : 'Race', {
        color: '#5c4668',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    addHitTarget(`rainbow-cup-race:${event.courseId}`, buttonX, y, 156, () =>
      onRaceSelected(event.courseId),
    );
    raceButtons.push({ courseId: event.courseId, button });
    children.push(button, buttonLabel);
  });

  if (complete && series === 'league') {
    children.push(
      scene.add
        .text(GAME_WIDTH / 2, 586, '🎏 Rainbow Cup Pennant added to your Cottage decorations', {
          color: '#765368',
          fontFamily: 'system-ui, sans-serif',
          fontSize: '16px',
          fontStyle: 'bold',
        })
        .setOrigin(0.5),
    );
  }

  const close = scene.add
    .rectangle(GAME_WIDTH / 2, 645, 148, 50, 0xeee1f7, 1)
    .setStrokeStyle(2, 0xb58bc0, 1);
  const closeLabel = scene.add
    .text(GAME_WIDTH / 2, 645, 'Close', {
      color: '#5c4668',
      fontFamily: 'system-ui, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
    })
    .setOrigin(0.5);
  const keyboardHint = scene.add
    .text(
      GAME_WIDTH / 2,
      608,
      `↑ / ↓ Choose a race    Enter Start    Esc Close${otherCup ? '    C Switch Cup' : ''}`,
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
    raceButtons.forEach(({ button }, index) => {
      const focused = index === selected;
      button.setStrokeStyle(focused ? 4 : 2, focused ? 0x6f427c : 0xb58bc0, 1);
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
