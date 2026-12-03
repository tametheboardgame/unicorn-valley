import Phaser from 'phaser';
import { RACE_MUSIC_ACTIVE } from '../../content/audioBindings';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { RACE_HUB_CUPS } from '../racing/RaceHubCups';
import { createRacePlate } from '../racing/RaceInterface';
import { getRainbowCupPoints, recordCupTrail } from '../racing/RainbowCupPoints';
import {
  createRiderTrialRun,
  RIDER_TRAILS,
  type RiderLane,
  type RiderObstacle,
  type RiderTrail,
  type RiderTrailKey,
  stepRiderTrialRun,
} from '../racing/RiderTrialRun';
import { getBrowserSaveService } from '../save/browserSaveService';
import { UI_DESIGN_TOKENS } from '../ui/UiDesignSystem';
import { createUiText } from '../ui/UiPrimitives';
import { setCrystalCupHubPlayerSpawn } from '../world/CrystalCupHubMap';
import type { MapPoint } from '../world/MapTraversal';
import { setRainbowRunHubPlayerSpawn } from '../world/RainbowRunHubMap';

const HORIZON = 235;
const LOOKAHEAD = 640;
const CENTRE = GAME_WIDTH / 2;
const ROAD_BOTTOM = GAME_HEIGHT + 30;
const ROAD_EDGE_LANE = 1.5;
const LANE_CHANGE_MS = 140;
interface RiderButtonStyle {
  width: number;
  height: number;
  tone: 'gold' | 'purple';
}

const RIDER_CONTROL_STYLE: RiderButtonStyle = { width: 154, height: 64, tone: 'gold' };
const PRIMARY_RESULT_STYLE: RiderButtonStyle = { width: 248, height: 58, tone: 'gold' };
const SECONDARY_RESULT_STYLE: RiderButtonStyle = {
  width: 200,
  height: UI_DESIGN_TOKENS.control.minimumTouchTargetPx,
  tone: 'purple',
};
const COLOURS = {
  meadow: { sky: 0x9de1e9, far: 0x7fbea6, verge: 0x85bf85, road: 0xc8a873, post: 0x78d6c7 },
  crystal: { sky: 0x536394, far: 0x6b87ad, verge: 0x47597e, road: 0x819bb9, post: 0xbcecff },
} as const;
interface RiderTrialPreviewEntry {
  trail?: RiderTrailKey;
  returnScene?: 'RainbowRunEntryScene' | 'CrystalCupEntryScene';
  returnPoint?: MapPoint;
  returnToCup?: () => void;
}

function project(distance: number, lane: number): { x: number; y: number; scale: number } {
  const proximity = Phaser.Math.Clamp(1 - distance / LOOKAHEAD, 0, 1);
  const perspective = proximity ** 2;
  const roadHalfWidth = Phaser.Math.Linear(39, 415, perspective);
  return {
    x: CENTRE + (lane / ROAD_EDGE_LANE) * roadHalfWidth,
    y: Phaser.Math.Linear(HORIZON, ROAD_BOTTOM, perspective),
    scale: Phaser.Math.Linear(0.1, 1, perspective),
  };
}

export class RiderTrialPreviewScene extends Phaser.Scene {
  private trailKey: RiderTrailKey = 'meadow';
  private returnScene: RiderTrialPreviewEntry['returnScene'];
  private returnPoint: RiderTrialPreviewEntry['returnPoint'];
  private returnToCup: RiderTrialPreviewEntry['returnToCup'];
  private run = createRiderTrialRun();
  private lane: RiderLane = 0;
  private visualLane = 0;
  private jump = false;
  private duck = false;
  private track: Phaser.GameObjects.Graphics | null = null;
  private unicorn: Phaser.GameObjects.Graphics | null = null;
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
    this.data.set(RACE_MUSIC_ACTIVE, false);
    this.returnScene = entry.returnScene;
    this.returnPoint = entry.returnPoint;
    this.returnToCup = entry.returnToCup;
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
    this.unicorn = this.add.graphics().setName('rider-unicorn');
    this.drawUnicorn(this.unicorn);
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
    this.addControl(88, 625, '‹ Left', () => this.steer(-1), undefined, 'rider-left');
    this.addControl(253, 625, 'Right ›', () => this.steer(1), undefined, 'rider-right');
    this.addControl(
      GAME_WIDTH - 253,
      625,
      '↑ Jump',
      () => {
        this.jump = true;
      },
      undefined,
      'rider-jump',
    );
    this.addControl(
      GAME_WIDTH - 88,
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
    keyboard?.on('keydown-ENTER', this.acceptNotice, this);
    keyboard?.on('keydown-ESC', this.leave, this);
    keyboard?.addCapture(['LEFT', 'RIGHT', 'DOWN', 'SPACE']);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      keyboard?.off('keydown-LEFT', this.left, this);
      keyboard?.off('keydown-RIGHT', this.right, this);
      keyboard?.off('keydown-SPACE', this.jumpKey, this);
      keyboard?.off('keydown-DOWN', this.duckKey, this);
      keyboard?.off('keyup-DOWN', this.releaseDuck, this);
      keyboard?.off('keydown-ENTER', this.acceptNotice, this);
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
    style = RIDER_CONTROL_STYLE,
  ): Phaser.GameObjects.Container {
    const { width, height, tone } = style;
    const button = createRacePlate(this, x, y, width, height, tone, Math.min(26, height / 2))
      .setName(name)
      .setDepth(2);
    button.add(
      createUiText(this, 0, 0, title, {
        color: tone === 'purple' ? '#fff8ed' : '#35223f',
        fontStyle: 'bold',
        fontSize: tone === 'purple' ? '18px' : '21px',
      }).setOrigin(0.5),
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
    this.returnToCup?.();
    this.scene.start(
      this.returnScene ?? 'TitleScene',
      this.returnToCup && this.returnScene === 'RainbowRunEntryScene'
        ? { clubhouse: true }
        : undefined,
    );
  }

  private steer(direction: -1 | 1): void {
    this.lane = Phaser.Math.Clamp(this.lane + direction, -1, 1) as RiderLane;
  }

  private acceptNotice(event: KeyboardEvent): void {
    if (event.repeat) return;
    if (this.isPerfectFinish()) this.leave();
    else this.start();
  }

  private saveCupScore(): string {
    if (!this.returnScene) return '';
    const saveService = getBrowserSaveService();
    const save = saveService.load() ?? saveService.createNewGame();
    const result = recordCupTrail(save, this.trailKey, this.run.collected.length);
    if (result.save !== save) saveService.save(result.save);
    const cup = RACE_HUB_CUPS[this.trailKey];
    if (result.trophyItemId) return `\n🏆 You won the ${cup.title}!`;
    if (getRainbowCupPoints(result.save, this.trailKey).complete) {
      return '\nSee the podium at the Cup board.';
    }
    return '';
  }

  private isPerfectFinish(): boolean {
    return (
      this.run.outcome === 'clear' &&
      this.run.collected.length === RIDER_TRAILS[this.trailKey].sparkles.length
    );
  }

  private start(): void {
    if (this.run.outcome === 'riding') return;
    this.notice?.destroy();
    this.notice = null;
    this.lane = 0;
    this.visualLane = 0;
    this.jump = false;
    this.duck = false;
    this.run = createRiderTrialRun('riding');
    this.data.set(RACE_MUSIC_ACTIVE, true);
  }

  private showNotice(title: string, description: string, retryLabel: string): void {
    const finished = this.run.outcome === 'clear';
    const returnFirst = this.isPerfectFinish();
    const panel = createRacePlate(
      this,
      CENTRE,
      finished ? 315 : 300,
      630,
      finished ? 330 : 266,
      'plum',
    )
      .setDepth(12)
      .setName(finished ? 'rider-clear' : 'rider-notice');
    panel.add([
      createUiText(this, 0, finished ? -94 : -81, title, {
        color: '#fff8ed',
        fontSize: '36px',
        fontStyle: 'bold',
      }).setOrigin(0.5),
      createUiText(this, 0, finished ? -28 : -11, description, {
        color: '#f1e1fa',
        fontSize: '20px',
        align: 'center',
        wordWrap: { width: 530 },
      }).setOrigin(0.5),
    ]);
    if (finished) {
      const actions = [
        { label: retryLabel, press: () => this.start(), name: 'rider-result-retry' },
        {
          label: this.returnToCup
            ? 'Back to Cup'
            : this.returnScene
              ? 'Back to Race Hub'
              : 'Back to Home',
          press: () => this.leave(),
          name: 'rider-result-return',
        },
      ];
      if (returnFirst) actions.reverse();
      const primaryY = 38;
      const secondaryY =
        primaryY +
        (PRIMARY_RESULT_STYLE.height + SECONDARY_RESULT_STYLE.height) / 2 +
        UI_DESIGN_TOKENS.spacing.lgPx;
      for (const [index, { label, press, name }] of actions.entries()) {
        panel.add(
          this.addControl(
            0,
            index === 0 ? primaryY : secondaryY,
            label,
            press,
            undefined,
            name,
            index === 0 ? PRIMARY_RESULT_STYLE : SECONDARY_RESULT_STYLE,
          ),
        );
      }
    } else {
      panel.add(this.addControl(0, 65, retryLabel, () => this.start(), undefined, 'rider-start'));
    }
    this.notice = panel;
  }

  public update(_time: number, delta: number): void {
    if (this.run.outcome !== 'riding' && this.progress?.text) return;
    const trail = RIDER_TRAILS[this.trailKey];
    if (this.run.outcome === 'riding') {
      this.run = stepRiderTrialRun(this.run, trail, delta / 1000, this.lane, this.jump, this.duck);
      if (this.run.outcome !== 'riding') this.data.set(RACE_MUSIC_ACTIVE, false);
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
        const cupMessage = this.saveCupScore();
        this.showNotice(
          'Trail cleared!',
          `${this.run.collected.length} of ${trail.sparkles.length} sparkles collected. ${this.isPerfectFinish() ? 'Perfect trail!' : 'Race again to try for them all.'}${cupMessage}`,
          'Race again',
        );
      }
    }
    this.jump = false;
    const laneStep = delta / LANE_CHANGE_MS;
    this.visualLane += Phaser.Math.Clamp(this.lane - this.visualLane, -laneStep, laneStep);
    const jumpArc = Math.sin((Math.PI * this.run.jumpRemaining) / 0.9);
    this.unicorn?.setPosition(
      project(0, this.visualLane).x,
      GAME_HEIGHT - 39 + (this.duck ? 43 : 0) - 88 * jumpArc,
    );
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
    const nearLeft = project(0, -ROAD_EDGE_LANE);
    const nearRight = project(0, ROAD_EDGE_LANE);
    const farLeft = project(LOOKAHEAD, -ROAD_EDGE_LANE);
    const farRight = project(LOOKAHEAD, ROAD_EDGE_LANE);
    track.fillStyle(colours.road, 1);
    track.fillTriangle(farLeft.x, farLeft.y, farRight.x, farRight.y, nearRight.x, nearRight.y);
    track.fillTriangle(farLeft.x, farLeft.y, nearRight.x, nearRight.y, nearLeft.x, nearLeft.y);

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
  }

  private drawUnicorn(unicorn: Phaser.GameObjects.Graphics): void {
    for (const side of [-1, 1]) {
      unicorn.fillStyle(0x64365f, 1).fillTriangle(side * 70, 23, side * 66, -60, side * 22, 10);
      unicorn.fillStyle(0xeaa9cf, 1).fillTriangle(side * 61, 12, side * 61, -46, side * 30, 10);
      unicorn.fillStyle(0xf9c7d4, 1).fillTriangle(side * 54, 5, side * 57, -31, side * 36, 8);
    }
    unicorn.fillStyle(0x69465c, 1).fillTriangle(-19, 8, 0, -88, 19, 8);
    unicorn.fillStyle(0xffdd89, 1).fillTriangle(-14, 5, 0, -75, 13, 5);
    unicorn.lineStyle(4, 0xc98854, 0.8).lineBetween(-7, -28, 7, -39);
    unicorn.lineBetween(-10, -8, 10, -20);
    unicorn.fillStyle(0x64365f, 1).fillEllipse(0, 44, 183, 128);
    unicorn.fillStyle(0xf0afd7, 1).fillEllipse(0, 45, 171, 116);
    unicorn.fillStyle(0x654395, 1).fillEllipse(14, 50, 102, 121);
    unicorn.fillStyle(0xa987d0, 1).fillEllipse(21, 49, 66, 101);
  }

  private drawFinish(track: Phaser.GameObjects.Graphics, depth: number): void {
    this.finishSign?.setVisible(depth < LOOKAHEAD && depth >= 0);
    if (depth >= LOOKAHEAD || depth < 0) return;
    const { x, y, scale } = project(depth, 0);
    const half = project(depth, 1.45).x - x;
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
      const width = 2 * (project(depth, 1.35).x - x);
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
      const half = project(depth, 1.4).x - x;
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
