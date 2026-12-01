import type Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import type { SaveGame } from '../save/saveSchema';
import { getRainbowCupEventStates, isRainbowCupComplete } from './RainbowCup';

function formatBestTime(bestTimeMs: number | null): string {
  return bestTimeMs === null ? 'Not finished yet' : `Best ${(bestTimeMs / 1000).toFixed(1)}s`;
}

export function createRainbowCupOverlay(
  scene: Phaser.Scene,
  save: SaveGame,
  onRaceSelected: (courseId: string) => void,
  onClosed: () => void,
): Phaser.GameObjects.Container {
  const events = getRainbowCupEventStates(save);
  const complete = isRainbowCupComplete(save);
  const finishCount = events.filter((event) => event.completed).length;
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
    scene.add.rectangle(GAME_WIDTH / 2 + 10, GAME_HEIGHT / 2 + 10, 900, 650, 0x3e3650, 0.38),
    scene.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 880, 630, 0xfff9e8, 0.99)
      .setStrokeStyle(6, 0xb78ab9, 1),
    scene.add
      .text(GAME_WIDTH / 2, 82, complete ? '🏆 Rainbow Cup Complete!' : '🏆 Rainbow Cup', {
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
          ? 'You finished every regular course. Every finish counted.'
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

  events.forEach((event, index) => {
    const y = 185 + index * 78;
    const row = scene.add
      .rectangle(GAME_WIDTH / 2, y, 750, 64, event.completed ? 0xe9f6d7 : 0xf4e9f8, 1)
      .setStrokeStyle(3, event.unlocked ? 0xb58bc0 : 0xc2b9c6, 0.9);
    const status = event.completed
      ? `✓ ${formatBestTime(event.bestTimeMs)}`
      : event.unlocked
        ? `Ready • ${formatBestTime(event.bestTimeMs)}`
        : `🔒 ${event.clue}`;
    const text = scene.add
      .text(GAME_WIDTH / 2 - 338, y, `${event.icon}  ${event.name}\n${status}`, {
        color: event.unlocked ? '#5d4c68' : '#8a808e',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        lineSpacing: 4,
        wordWrap: { width: 670 },
      })
      .setOrigin(0, 0.5)
      .setName(`rainbow-cup-status:${event.courseId}`);
    children.push(row, text);

    if (!event.unlocked) {
      return;
    }
    const buttonX = GAME_WIDTH / 2 + 277;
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

  if (complete) {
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
    .text(GAME_WIDTH / 2, 608, '↑ / ↓ Choose a race    Enter Start    Esc Close', {
      color: '#755e7d',
      fontFamily: 'system-ui, sans-serif',
      fontSize: '15px',
    })
    .setOrigin(0.5);
  children.push(close, closeLabel, keyboardHint);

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
    if (!['ArrowUp', 'ArrowDown', 'Enter', 'Escape'].includes(event.code)) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.repeat) return;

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
