import type Phaser from 'phaser';
import { createRacePlate } from './RaceInterface';
import { getBrowserRaceSettingsStore, type RaceAssistanceMode } from './RaceSettings';

export interface RaceAssistanceControl {
  container: Phaser.GameObjects.Container;
  getMode(): RaceAssistanceMode;
}

export function createRaceAssistanceControl(
  scene: Phaser.Scene,
  onModeChanged?: (mode: RaceAssistanceMode, description: string) => void,
): RaceAssistanceControl {
  const store = getBrowserRaceSettingsStore();
  let mode = store.load().assistanceMode;

  const x = 110,
    y = 98;
  const container = createRacePlate(scene, x, y, 184, 48, 'plum', 23)
    .setName('race-assistance-control')
    .setScrollFactor(0)
    .setDepth(113);
  const modeText = scene.add
    .text(-21, 0, 'Extra help', {
      fontFamily: 'system-ui, sans-serif',
      fontStyle: 'bold',
      fontSize: '16px',
      color: '#fff8ed',
    })
    .setOrigin(0.5);
  const state = scene.add
    .text(54, 0, '', { fontFamily: 'system-ui, sans-serif', fontSize: '16px', fontStyle: 'bold' })
    .setOrigin(0.5)
    .setName('race-assistance-toggle-label');
  container.add([modeText, state]);
  const refreshLabel = () => {
    const on = mode === 'extra-help';
    state.setText(on ? 'ON' : 'OFF').setColor(on ? '#ffdc87' : '#dfccea');
  };
  refreshLabel();
  // A nested interactive child inherits the camera scroll in Phaser hit testing.
  // Give the visual and its actual target the same fixed screen coordinates.
  scene.add
    .zone(x, y, 184, 48)
    .setName('race-assistance-toggle')
    .setScrollFactor(0)
    .setDepth(114)
    .setInteractive({ useHandCursor: true })
    .on('pointerdown', () => {
      mode = mode === 'standard' ? 'extra-help' : 'standard';
      store.update({ assistanceMode: mode });
      refreshLabel();
      onModeChanged?.(
        mode,
        mode === 'standard'
          ? 'Extra help off · Standard pace'
          : scene.children.getByName('surf-trick-target')
            ? 'Extra help on · Faster surfing'
            : 'Extra help on · Faster running and easier jumps',
      );
    });

  return {
    container,
    getMode: () => mode,
  };
}
