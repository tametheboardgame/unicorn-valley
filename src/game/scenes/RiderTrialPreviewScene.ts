import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { createRacePlate } from '../racing/RaceInterface';
import {
  createRiderTrialRun,
  RIDER_TRAILS,
  type RiderLane,
  type RiderObstacle,
  type RiderTrail,
  type RiderTrailKey,
  stepRiderTrialRun,
} from '../racing/RiderTrialRun';
import { createUiText } from '../ui/UiPrimitives';
import { setCrystalCupHubPlayerSpawn } from '../world/CrystalCupHubMap';
import type { MapPoint } from '../world/MapTraversal';
import { setRainbowRunHubPlayerSpawn } from '../world/RainbowRunHubMap';

const HORIZON = 235;
const LOOKAHEAD = 640;
const CENTRE = GAME_WIDTH / 2;
const ROAD_BOTTOM = GAME_HEIGHT + 30;
const COLOURS = {
  meadow: { sky: 0x9de1e9, far: 0x7fbea6, verge: 0x85bf85, road: 0xc8a873, post: 0x78d6c7 },
  crystal: { sky: 0x536394, far: 0x6b87ad, verge: 0x47597e, road: 0x819bb9, post: 0xbcecff },
} as const;
interface RiderTrialPreviewEntry {
  trail?: RiderTrailKey;
  returnScene?: 'RainbowRunEntryScene' | 'CrystalCupEntryScene';
  returnPoint?: MapPoint;
}

function project(distance: number, lane: number): { x: number; y: number; scale: number } {
  const proximity = Phaser.Math.Clamp(1 - distance / LOOKAHEAD, 0, 1);
  const perspective = proximity ** 2;
  return {
    x: CENTRE + lane * Phaser.Math.Linear(12, 222, perspective),
    y: Phaser.Math.Linear(HORIZON, ROAD_BOTTOM, perspective),
    scale: Phaser.Math.Linear(0.1, 1, perspective),
  };
}

export class RiderTrialPreviewScene extends Phaser.Scene {
  private trailKey: RiderTrailKey = 'meadow';
  private returnScene: RiderTrialPreviewEntry['returnScene'];
  private returnPoint: RiderTrialPreviewEntry['returnPoint'];
  private run = createRiderTrialRun();
  private lane: RiderLane = 0;
  private cameraLane = 0;
  private jump = false;
  private duck = false;
  private track: Phaser.GameObjects.Graphics | null = null;
  private progress: Phaser.GameObjects.Text | null = null;
  private score: Phaser.GameObjects.Text | null = null;
  private finishSign: Phaser.GameObjects.Text | null = null;
  private duckCue: Phaser.GameObjects.Text | null = null;
  private hint: Phaser.GameObjects.Text | null = null;
  private notice: Phaser.GameObjects.Container | null = null;

  public constructor() {
    super('RiderTrialPreviewScene');
  }

  public create(entry: RiderTrialPreviewEntry = {}): void {
    this.returnScene = entry.returnScene;
    this.returnPoint = entry.returnPoint;
    this.trailKey =
      (entry.trail ?? new URLSearchParams(globalThis.location.search).get('trail')) === 'crystal'
        ? 'crystal'
        : 'meadow';
    const colours = COLOURS[this.trailKey];
    this.cameras.main.setBackgroundColor(colours.sky);
    this.add.circle(944, 119, 52, 0xffe7b2, 0.92);
    this.add.ellipse(245, HORIZON + 4, 760, 240, colours.far, 0.81);
    this.add.ellipse(1080, HORIZON + 8, 810, 257, colours.far, 0.9);
    this.track = this.add.graphics();
    this.finishSign = createUiText(this, CENTRE, HORIZON, 'FINISH', {
      fontStyle: 'bold',
      fontSize: '30px',
      color: '#fff8ed',
      stroke: '#35223f',
      strokeThickness: 7,
    })
      .setOrigin(0.5)
      .setName('rider-finish-gate')
      .setVisible(false);
    const title = createRacePlate(this, CENTRE, 50, 570, 64, 'plum');
    title.add(
      createUiText(this, 0, 0, RIDER_TRAILS[this.trailKey].title, {
        color: '#fff8ed',
        fontSize: '28px',
        fontStyle: 'bold',
      }).setOrigin(0.5),
    );
    this.progress = createUiText(this, 1150, 73, '', {
      fontSize: '18px',
      color: '#fff8ed',
      fontStyle: 'bold',
      stroke: '#3b234e',
      strokeThickness: 5,
    })
      .setOrigin(0.5)
      .setName('rider-progress');
    this.score = createUiText(this, 1150, 41, '', {
      color: '#fff0a3',
      fontSize: '22px',
      fontStyle: 'bold',
      stroke: '#35223f',
      strokeThickness: 6,
    })
      .setOrigin(0.5)
      .setName('rider-sparkles');
    this.duckCue = createUiText(this, CENTRE, 661, '↓ Ducking', {
      color: '#fff8ed',
      fontStyle: 'bold',
      fontSize: '19px',
      stroke: '#35223f',
      strokeThickness: 6,
    })
      .setOrigin(0.5)
      .setDepth(3)
      .setName('rider-ducking')
      .setVisible(false);
    this.hint = createUiText(this, CENTRE, 115, '', {
      fontSize: '18px',
      color: '#fff8ed',
      fontStyle: 'bold',
      stroke: '#3b234e',
      strokeThickness: 5,
    }).setOrigin(0.5);
    this.addControl(112, 625, '‹ Left', () => this.steer(-1), undefined, 'rider-left');
    this.addControl(289, 625, 'Right ›', () => this.steer(1), undefined, 'rider-right');
    this.addControl(
      990,
      625,
      '↑ Jump',
      () => {
        this.jump = true;
      },
      undefined,
      'rider-jump',
    );
    this.addControl(
      1168,
      625,
      '↓ Duck',
      () => {
        this.duck = true;
      },
      () => {
        this.duck = false;
      },
      'rider-duck',
    );
    this.addControl(
      108,
      50,
      this.returnScene ? '‹ Race hub' : '‹ Home',
      () => this.leave(),
      undefined,
      'rider-home',
    );

    const keyboard = this.input.keyboard;
    keyboard?.on('keydown-LEFT', this.left, this);
    keyboard?.on('keydown-RIGHT', this.right, this);
    keyboard?.on('keydown-SPACE', this.jumpKey, this);
    keyboard?.on('keydown-DOWN', this.duckKey, this);
    keyboard?.on('keyup-DOWN', this.releaseDuck, this);
    keyboard?.on('keydown-ENTER', this.start, this);
    keyboard?.on('keydown-ESC', this.leave, this);
    keyboard?.addCapture(['LEFT', 'RIGHT', 'DOWN', 'SPACE']);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      keyboard?.off('keydown-LEFT', this.left, this);
      keyboard?.off('keydown-RIGHT', this.right, this);
      keyboard?.off('keydown-SPACE', this.jumpKey, this);
      keyboard?.off('keydown-DOWN', this.duckKey, this);
      keyboard?.off('keyup-DOWN', this.releaseDuck, this);
      keyboard?.off('keydown-ENTER', this.start, this);
      keyboard?.off('keydown-ESC', this.leave, this);
    });
    this.run = createRiderTrialRun();
    this.showNotice(
      'Ride the trail',
      'Your unicorn runs for you. Collect glowing gold sparkles. Steer around markers, jump logs and duck under arches.',
      'Start trail',
    );
  }

  private addControl(
    x: number,
    y: number,
    title: string,
    press: () => void,
    release: (() => void) | undefined,
    name: string,
  ): Phaser.GameObjects.Container {
    const button = createRacePlate(this, x, y, 154, 64, 'gold', 26).setName(name).setDepth(2);
    button.add(
      createUiText(this, 0, 0, title, { fontStyle: 'bold', fontSize: '21px' }).setOrigin(0.5),
    );
    button.setInteractive({ useHandCursor: true });
    button.on('pointerdown', press);
    if (release) {
      button.on('pointerup', release);
      button.on('pointerupoutside', release);
      button.on('pointerout', release);
    }
    return button;
  }

  private left(event: KeyboardEvent): void {
    if (!event.repeat) this.steer(-1);
  }
  private right(event: KeyboardEvent): void {
    if (!event.repeat) this.steer(1);
  }
  private jumpKey(event: KeyboardEvent): void {
    if (!event.repeat) this.jump = true;
  }
  private duckKey(): void {
    this.duck = true;
  }
  private releaseDuck(): void {
    this.duck = false;
  }
  private leave(): void {
    if (this.returnPoint) {
      const position = { x: this.returnPoint.x, y: this.returnPoint.y + 76 };
      if (this.returnScene === 'RainbowRunEntryScene') setRainbowRunHubPlayerSpawn(position);
      if (this.returnScene === 'CrystalCupEntryScene') setCrystalCupHubPlayerSpawn(position);
    }
    this.scene.start(this.returnScene ?? 'TitleScene');
  }

  private steer(direction: -1 | 1): void {
    this.lane = Phaser.Math.Clamp(this.lane + direction, -1, 1) as RiderLane;
  }

  private start(event?: KeyboardEvent): void {
    if (event?.repeat || this.run.outcome === 'riding') return;
    this.notice?.destroy();
    this.notice = null;
    this.lane = 0;
    this.cameraLane = 0;
    this.jump = false;
    this.duck = false;
    this.run = createRiderTrialRun('riding');
  }

  private showNotice(title: string, description: string, action: string): void {
    const panel = createRacePlate(this, CENTRE, 300, 630, 266, 'plum')
      .setDepth(12)
      .setName(title === 'Trail cleared!' ? 'rider-clear' : 'rider-notice');
    panel.add([
      createUiText(this, 0, -81, title, {
        color: '#fff8ed',
        fontSize: '36px',
        fontStyle: 'bold',
      }).setOrigin(0.5),
      createUiText(this, 0, -11, description, {
        color: '#f1e1fa',
        fontSize: '20px',
        align: 'center',
        wordWrap: { width: 530 },
      }).setOrigin(0.5),
      this.addControl(0, 65, action, () => this.start(), undefined, 'rider-start'),
    ]);
    this.notice = panel;
  }

  public update(_time: number, delta: number): void {
    if (this.run.outcome !== 'riding' && this.progress?.text) return;
    const trail = RIDER_TRAILS[this.trailKey];
    if (this.run.outcome === 'riding') {
      this.run = stepRiderTrialRun(this.run, trail, delta / 1000, this.lane, this.jump, this.duck);
      const need = this.run.hit?.action;
      if (need) {
        const advice =
          need === 'jump'
            ? 'Jump over the log.'
            : need === 'duck'
              ? 'Hold Duck under the arch.'
              : 'Steer to a clear lane around the marker.';
        this.showNotice('Try the trail again', advice, 'Try again');
      } else if (this.run.outcome === 'clear') {
        const perfect = this.run.collected.length === trail.sparkles.length;
        this.showNotice(
          'Trail cleared!',
          `${this.run.collected.length} of ${trail.sparkles.length} sparkles collected. ${perfect ? 'Perfect trail!' : 'Ride again to try for them all.'}`,
          'Ride again',
        );
      }
    }
    this.jump = false;
    this.cameraLane = Phaser.Math.Linear(this.cameraLane, this.lane, Math.min(1, delta / 90));
    this.progress?.setText(`${Math.floor((this.run.distance / trail.distance) * 100)}% complete`);
    this.score?.setText(`✦ ${this.run.collected.length} / ${trail.sparkles.length}`);
    this.duckCue?.setVisible(this.run.outcome === 'riding' && this.duck);
    const ahead = trail.obstacles.find((obstacle) => obstacle.distance > this.run.distance);
    this.hint?.setText(
      this.run.outcome !== 'riding'
        ? ''
        : ahead?.action === 'jump'
          ? 'Log ahead · Jump'
          : ahead?.action === 'duck'
            ? 'Low arch ahead · Duck'
            : ahead
              ? 'Marker ahead · Steer'
              : 'Ride through the chequered finish',
    );
    this.drawTrack(trail);
  }

  private drawTrack(trail: RiderTrail): void {
    const track = this.track;
    if (!track) return;
    const colours = COLOURS[this.trailKey];
    track.clear();
    track.fillStyle(colours.verge, 1).fillRect(0, HORIZON, GAME_WIDTH, GAME_HEIGHT - HORIZON);
    track.fillStyle(colours.road, 1);
    track.fillTriangle(601, HORIZON, 679, HORIZON, 1055, ROAD_BOTTOM);
    track.fillTriangle(601, HORIZON, 1055, ROAD_BOTTOM, 225, ROAD_BOTTOM);

    for (
      let distance = LOOKAHEAD - ((this.run.distance + LOOKAHEAD) % 72);
      distance > 0;
      distance -= 72
    ) {
      for (const lane of [-1.62, 1.62]) {
        const { x, y, scale } = project(distance, lane);
        track.fillStyle(colours.post, 0.9).fillEllipse(x, y - 15 * scale, 11 * scale, 33 * scale);
      }
      for (const lane of [-0.5, 0.5]) {
        const near = project(distance, lane);
        const far = project(distance + 26, lane);
        track
          .lineStyle(2 + near.scale * 3, 0xfff6db, 0.65)
          .lineBetween(near.x, near.y, far.x, far.y);
      }
    }

    this.drawFinish(track, trail.distance - this.run.distance);
    for (const sparkle of trail.sparkles) {
      const depth = sparkle.distance - this.run.distance;
      if (depth <= 0 || depth >= LOOKAHEAD) continue;
      const { x, y, scale } = project(depth, sparkle.lane);
      const rise = y - 61 * scale;
      track.fillStyle(0xffe695, 0.35).fillCircle(x, rise, 38 * scale);
      track.fillStyle(0x663e39, 0.94).fillCircle(x, rise, 23 * scale);
      track.fillStyle(0xffde74, 1).fillCircle(x, rise, 20 * scale);
      track
        .fillStyle(0xfffbda, 1)
        .fillTriangle(x - 14 * scale, rise, x, rise - 32 * scale, x + 14 * scale, rise);
      track.fillTriangle(x - 14 * scale, rise, x, rise + 32 * scale, x + 14 * scale, rise);
    }
    for (let index = trail.obstacles.length - 1; index >= 0; index -= 1) {
      const obstacle = trail.obstacles[index];
      const depth = obstacle.distance - this.run.distance;
      if (depth >= 0 && depth < LOOKAHEAD) this.drawObstacle(track, obstacle, depth);
    }
    this.drawUnicorn(track);
  }

  private drawUnicorn(track: Phaser.GameObjects.Graphics): void {
    const jumpArc = Math.sin((Math.PI * this.run.jumpRemaining) / 0.9);
    const frontX = CENTRE + this.cameraLane * 150;
    const frontY = GAME_HEIGHT - 39 + (this.duck ? 43 : 0) - 88 * jumpArc;
    for (const side of [-1, 1]) {
      track
        .fillStyle(0x64365f, 1)
        .fillTriangle(
          frontX + side * 70,
          frontY + 23,
          frontX + side * 66,
          frontY - 60,
          frontX + side * 22,
          frontY + 10,
        );
      track
        .fillStyle(0xeaa9cf, 1)
        .fillTriangle(
          frontX + side * 61,
          frontY + 12,
          frontX + side * 61,
          frontY - 46,
          frontX + side * 30,
          frontY + 10,
        );
      track
        .fillStyle(0xf9c7d4, 1)
        .fillTriangle(
          frontX + side * 54,
          frontY + 5,
          frontX + side * 57,
          frontY - 31,
          frontX + side * 36,
          frontY + 8,
        );
    }
    track
      .fillStyle(0x69465c, 1)
      .fillTriangle(frontX - 19, frontY + 8, frontX, frontY - 88, frontX + 19, frontY + 8);
    track
      .fillStyle(0xffdd89, 1)
      .fillTriangle(frontX - 14, frontY + 5, frontX, frontY - 75, frontX + 13, frontY + 5);
    track.lineStyle(4, 0xc98854, 0.8).lineBetween(frontX - 7, frontY - 28, frontX + 7, frontY - 39);
    track.lineBetween(frontX - 10, frontY - 8, frontX + 10, frontY - 20);
    track.fillStyle(0x64365f, 1).fillEllipse(frontX, frontY + 44, 183, 128);
    track.fillStyle(0xf0afd7, 1).fillEllipse(frontX, frontY + 45, 171, 116);
    track.fillStyle(0x654395, 1).fillEllipse(frontX + 14, frontY + 50, 102, 121);
    track.fillStyle(0xa987d0, 1).fillEllipse(frontX + 21, frontY + 49, 66, 101);
  }

  private drawFinish(track: Phaser.GameObjects.Graphics, depth: number): void {
    this.finishSign?.setVisible(depth < LOOKAHEAD && depth >= 0);
    if (depth >= LOOKAHEAD || depth < 0) return;
    const { x, y, scale } = project(depth, 0);
    const half = 329 * scale;
    const top = y - 196 * scale;
    const tile = (half * 2) / 12;
    for (const side of [-1, 1]) {
      track
        .lineStyle(19 * scale, 0x39253f, 1)
        .lineBetween(x + side * half, y, x + side * half, top);
      track.lineStyle(9 * scale, 0xffdf91, 1).lineBetween(x + side * half, y, x + side * half, top);
    }
    for (let column = 0; column < 12; column += 1) {
      for (let row = 0; row < 2; row += 1) {
        track.fillStyle((row + column) % 2 ? 0x402846 : 0xfff4db, 1);
        track.fillRect(x - half + column * tile, top + row * 18 * scale, tile + 1, 19 * scale);
        track.fillRect(x - half + column * tile, y + row * 9 * scale, tile + 1, 10 * scale);
      }
    }
    this.finishSign?.setPosition(x, top - 23 * scale).setScale(Math.max(0.35, scale));
  }

  private drawObstacle(
    track: Phaser.GameObjects.Graphics,
    obstacle: RiderObstacle,
    depth: number,
  ): void {
    const { x, y, scale } = project(depth, obstacle.lane === 'all' ? 0 : obstacle.lane);
    if (obstacle.action === 'dodge') {
      track
        .fillStyle(0x4c3455, 1)
        .fillRoundedRect(x - 47 * scale, y - 16 * scale, 94 * scale, 16 * scale, 5 * scale);
      track
        .fillStyle(0x50344f, 1)
        .fillTriangle(
          x - 43 * scale,
          y - 10 * scale,
          x,
          y - 105 * scale,
          x + 43 * scale,
          y - 10 * scale,
        );
      track
        .fillStyle(0xe78b7b, 1)
        .fillTriangle(
          x - 33 * scale,
          y - 18 * scale,
          x,
          y - 89 * scale,
          x + 33 * scale,
          y - 18 * scale,
        );
      track
        .lineStyle(8 * scale, 0xffd6b3, 1)
        .lineBetween(x - 15 * scale, y - 53 * scale, x + 15 * scale, y - 53 * scale)
        .lineBetween(x - 24 * scale, y - 33 * scale, x + 24 * scale, y - 33 * scale);
    } else if (obstacle.action === 'jump') {
      const width = 590 * scale;
      track
        .fillStyle(0x885140, 1)
        .fillRoundedRect(x - width / 2, y - 42 * scale, width, 44 * scale, 13 * scale);
      track
        .lineStyle(5 * scale, 0xffd49b, 0.85)
        .lineBetween(
          x - width / 2 + 20 * scale,
          y - 30 * scale,
          x + width / 2 - 20 * scale,
          y - 30 * scale,
        );
    } else {
      const half = 302 * scale;
      track.lineStyle(14 * scale, 0x563c82, 1).lineBetween(x - half, y, x - half, y - 138 * scale);
      track.lineBetween(x + half, y, x + half, y - 138 * scale);
      track
        .fillStyle(0xd0b2ee, 1)
        .fillRoundedRect(x - half, y - 138 * scale, half * 2, 27 * scale, 11 * scale);
      for (const offset of [-110, 0, 110]) {
        track.fillStyle(0xffda94, 1).fillCircle(x + offset * scale, y - 108 * scale, 10 * scale);
      }
    }
  }
}
