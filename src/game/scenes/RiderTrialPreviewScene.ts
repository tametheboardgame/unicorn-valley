import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { createRacePlate } from '../racing/RaceInterface';
import {
  createRiderTrialRun,
  RIDER_TRAILS,
  stepRiderTrialRun,
  type RiderLane,
  type RiderObstacle,
  type RiderTrailKey,
} from '../racing/RiderTrialRun';
import { createUiText } from '../ui/UiPrimitives';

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
  private run = createRiderTrialRun();
  private lane: RiderLane = 0;
  private cameraLane = 0;
  private jump = false;
  private duck = false;
  private track: Phaser.GameObjects.Graphics | null = null;
  private progress: Phaser.GameObjects.Text | null = null;
  private hint: Phaser.GameObjects.Text | null = null;
  private notice: Phaser.GameObjects.Container | null = null;

  public constructor() {
    super('RiderTrialPreviewScene');
  }

  public create(entry: RiderTrialPreviewEntry = {}): void {
    this.returnScene = entry.returnScene;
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
    const title = createRacePlate(this, CENTRE, 50, 570, 64, 'plum');
    title.add(
      createUiText(this, 0, 0, RIDER_TRAILS[this.trailKey].title, {
        color: '#fff8ed',
        fontSize: '28px',
        fontStyle: 'bold',
      }).setOrigin(0.5),
    );
    this.progress = createUiText(this, 1140, 50, '', {
      fontSize: '18px',
      color: '#fff8ed',
      fontStyle: 'bold',
      stroke: '#3b234e',
      strokeThickness: 5,
    })
      .setOrigin(0.5)
      .setName('rider-progress');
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
      'Your unicorn runs for you. Steer, jump or duck around obstacles.',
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
    const panel = createRacePlate(this, CENTRE, 300, 600, 240, 'plum')
      .setDepth(12)
      .setName(title === 'Trail cleared!' ? 'rider-clear' : 'rider-notice');
    panel.add([
      createUiText(this, 0, -63, title, {
        color: '#fff8ed',
        fontSize: '36px',
        fontStyle: 'bold',
      }).setOrigin(0.5),
      createUiText(this, 0, -7, description, {
        color: '#f1e1fa',
        fontSize: '20px',
        align: 'center',
        wordWrap: { width: 495 },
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
        this.showNotice('Trail cleared!', 'You reached the end without a bump.', 'Ride again');
      }
    }
    this.jump = false;
    this.cameraLane = Phaser.Math.Linear(this.cameraLane, this.lane, Math.min(1, delta / 90));
    this.progress?.setText(`${Math.floor((this.run.distance / trail.distance) * 100)}% complete`);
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
              : 'Clear path to the finish',
    );
    this.drawTrack(trail.obstacles);
  }

  private drawTrack(obstacles: readonly RiderObstacle[]): void {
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

    for (let index = obstacles.length - 1; index >= 0; index -= 1) {
      const obstacle = obstacles[index];
      const depth = obstacle.distance - this.run.distance;
      if (depth >= 0 && depth < LOOKAHEAD) this.drawObstacle(track, obstacle, depth);
    }

    const jumpArc = Math.sin((Math.PI * this.run.jumpRemaining) / 0.9);
    const frontX = CENTRE + this.cameraLane * 150;
    const frontY = ROAD_BOTTOM + (this.duck ? 24 : 0) - 90 * jumpArc;
    track.fillStyle(0xf0afd7, 1).fillEllipse(frontX, frontY + 37, 183, 128);
    track.fillStyle(0x8262b5, 1).fillEllipse(frontX + 24, frontY + 50, 115, 90);
    track.fillStyle(0xf0afd7, 1);
    track.fillTriangle(frontX - 54, frontY + 1, frontX - 48, frontY - 51, frontX - 22, frontY + 9);
    track.fillTriangle(frontX + 54, frontY + 1, frontX + 48, frontY - 51, frontX + 22, frontY + 9);
    track
      .fillStyle(0xffe39a, 1)
      .fillTriangle(frontX - 14, frontY, frontX, frontY - 76, frontX + 14, frontY);
  }

  private drawObstacle(
    track: Phaser.GameObjects.Graphics,
    obstacle: RiderObstacle,
    depth: number,
  ): void {
    const { x, y, scale } = project(depth, obstacle.lane === 'all' ? 0 : obstacle.lane);
    if (obstacle.action === 'dodge') {
      track
        .fillStyle(0xa270c6, 1)
        .fillTriangle(x - 44 * scale, y, x, y - 102 * scale, x + 44 * scale, y);
      track
        .fillStyle(0xf8cdf9, 1)
        .fillTriangle(x - 18 * scale, y - 13 * scale, x, y - 102 * scale, x + 20 * scale, y);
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
