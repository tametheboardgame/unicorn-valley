import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { gameEventBus } from '../events/GameEventBus';
import type Phaser from 'phaser';
import {
  getBrowserAtmosphericTimeService,
  type AtmosphericTimeState,
} from '../atmosphere/AtmosphericTimeService';
import type { HomeStyleState } from '../save/saveSchema';
import {
  COTTAGE_FURNITURE_DEPTH_ANCHORS,
  COTTAGE_INTERIOR_MAP,
  type CottageFurnitureDepthId,
} from '../world/CottageInteriorMap';
import { worldDepthForY } from '../world/WorldDepth';
import { cottageFrames, cottagePicture } from './CottageArt';

function furnitureDepth(id: CottageFurnitureDepthId, offset = 0) {
  return worldDepthForY(COTTAGE_FURNITURE_DEPTH_ANCHORS[id], offset);
}

export function renderCottagePermanentFurnishings(
  scene: Phaser.Scene,
  style: HomeStyleState,
  tableOccupied: boolean,
): () => void {
  const { fireplace, bed, teaTable, sofa, treasureShelf, door } =
    COTTAGE_INTERIOR_MAP.furnitureLayout;
  const plates = cottageFrames(style);
  const piece = (id: string, frame: string, x: number, y: number, depth: number) =>
    cottagePicture(scene, frame, x, y, depth, `cottage-furniture:${id}`);
  piece('fireplace', plates.fire, fireplace.x, fireplace.y - 34, furnitureDepth('fireplace'));
  piece('bed-rear', plates.bed, bed.x, bed.y - 34, worldDepthForY(bed.y - 42));
  piece('bed-foreground', plates.quilt, bed.x, bed.y + 62, furnitureDepth('bed'));
  const cushion = piece('sofa', plates.sofa, sofa.x, sofa.y - 22, furnitureDepth('sofa'));
  piece(
    'tea-chair-left',
    plates.chair,
    teaTable.x - 123,
    teaTable.y - 5,
    furnitureDepth('tea-chair-left'),
  );
  piece(
    'tea-chair-right',
    plates.chair,
    teaTable.x + 123,
    teaTable.y - 5,
    furnitureDepth('tea-chair-right'),
  ).setFlipX(true);
  piece(
    'tea-table-pedestal',
    'pedestal',
    teaTable.x,
    teaTable.y + 53,
    furnitureDepth('tea-table', -0.18),
  );
  piece(
    'tea-table',
    tableOccupied ? plates.table.replace('table-', 'clear-') : plates.table,
    teaTable.x,
    teaTable.y - 20,
    furnitureDepth('tea-table'),
  );
  piece(
    'treasure-shelf',
    'shelf',
    treasureShelf.x,
    treasureShelf.y - 58,
    furnitureDepth('treasure-shelf'),
  );
  scene.add
    .rectangle(door.x, COTTAGE_INTERIOR_MAP.roomShell.bottom, door.width + 18, 28, 0xe6aa67)
    .setName('cottage-exit-gap')
    .setDepth(6);
  piece('exit-frame', 'threshold', door.x, door.y + 19, furnitureDepth('exit'));

  const windows = COTTAGE_INTERIOR_MAP.windowLayout.map(({ x, y }, i) => ({
    view: piece(`window:${x}`, 'view-day', x, y + 3, 5).setFlipX(i === 0),
    light: cottagePicture(scene, 'sunbeam', x - 40, y + 201, 3.6),
  }));
  const time = getBrowserAtmosphericTimeService();
  const lightRoom = (state: AtmosphericTimeState) => {
    const sky = state === 'night' || state === 'sunset' ? state : 'day';
    for (const { view, light } of windows) {
      view.setFrame(`view-${sky}`);
      light.setAlpha(sky === 'night' ? 0 : sky === 'sunset' ? 0.52 : 0.9);
    }
  };
  lightRoom(time.getState());
  const unsubscribe = time.subscribe(lightRoom);
  const stop = gameEventBus.on('INTERACTION_ACTIVATED', ({ interactionId }) => {
    if (interactionId === 'interaction:cottage:sofa') {
      scene.tweens.killTweensOf(cushion);
      cushion.setScale(1).setY(sofa.y - 22);
      if (!isReducedMotionEnabled())
        scene.tweens.add({
          targets: cushion,
          scaleY: 0.94,
          y: sofa.y - 16,
          duration: 145,
          yoyo: true,
          ease: 'Sine.Out',
        });
      gleam(scene, sofa.x - 70, sofa.y - 22, 'spark');
      gleam(scene, sofa.x + 75, sofa.y - 22, 'spark');
    } else if (interactionId === 'interaction:cottage:fireplace') {
      gleam(scene, fireplace.x, fireplace.y + 23, 'ember');
    } else if (interactionId === 'interaction:cottage-treasure-display') {
      gleam(scene, treasureShelf.x, treasureShelf.y - 140, 'spark');
    } else if (interactionId === 'interaction:cottage:window') {
      const window = COTTAGE_INTERIOR_MAP.windowLayout[1];
      gleam(scene, window.x, window.y, 'spark');
    }
  });
  return () => {
    unsubscribe();
    stop();
  };
}

function gleam(scene: Phaser.Scene, x: number, y: number, frame: 'spark' | 'ember') {
  const light = cottagePicture(scene, frame, x, y, 46).setAlpha(0);
  scene.tweens.add({
    targets: light,
    alpha: 0.95,
    duration: 340,
    yoyo: true,
    ease: 'Sine.InOut',
    onComplete: () => light.destroy(),
  });
}
