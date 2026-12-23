import { WORLD } from '../../content/everhorn';
import { earningsLabel, finishRiderTrail } from '../racing/RaceEarnings';
import { formatShimmers } from '../economy/formatShimmers';
import Phaser from 'phaser';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { RACE_MUSIC_ACTIVE } from '../../content/audioBindings';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { returnFromMiniGame } from '../minigames/MiniGameLauncher';
import { type MiniGameSession, readMiniGameSession } from '../minigames/MiniGameSession';
import {
  BODY_COLOURS,
  colourValue,
  DEFAULT_UNICORN_APPEARANCE,
  HAIR_COLOURS,
  normaliseUnicornName,
  parseUnicornAppearance,
  type UnicornAppearance,
} from '../player/UnicornAppearance';
import { showRaceCupVictory } from '../racing/RaceCupVictory';
import { applyGrandFinalInvitation } from '../racing/GrandFinalProgression';
import { getRiderTrailKey, RIDER_CUP_EVENT_IDS } from '../racing/RaceHubCups';
import { createRacePlate, createRaceSparkleCounter } from '../racing/RaceInterface';
import { setRaceGateReturnSpawn } from '../racing/RaceReturnContext';
import { getRainbowCupPoints } from '../racing/RainbowCupPoints';
import {
  createRiderTrialRun,
  RIDER_TRAILS,
  type RiderLane,
  type RiderObstacle,
  type RiderTrail,
  type RiderTrailKey,
  stepRiderTrialRun,
} from '../racing/RiderTrialRun';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import { getPaintedUnicornArt } from '../player/PaintedUnicornRuntime';
import { getBrowserSaveService } from '../save/browserSaveService';
import type { SaveWriteStatus } from '../save/SaveService';
import { createResidentNameTag } from '../ui/CharacterNameTag';
import { browserHasRaceTouchCapability } from '../ui/RaceTouchCapability';
import { type RiderTrailAction, RiderTrailTouchControls } from '../ui/RiderTrailTouchControls';
import { UI_DESIGN_TOKENS } from '../ui/UiDesignSystem';
import { createUiText } from '../ui/UiPrimitives';
import { CRYSTAL_CUP_HUB_LOCATION_ID } from '../world/CrystalCupHubMap';
import { RAINBOW_RUN_HUB_LOCATION_ID } from '../world/RainbowRunHubMap';
import { WOODS_CUP_HUB_LOCATION_ID } from '../world/WhisperingWoodsMap';

const HORIZON = 235;
const LOOKAHEAD = 640;
const CENTRE = GAME_WIDTH / 2;
const ROAD_BOTTOM = GAME_HEIGHT + 30;
const ROAD_EDGE_LANE = 1.5;
const LANE_CHANGE_MS = 140;
const RIDER_Y = GAME_HEIGHT - 39;
const RIDER_HEAD_OFFSET = 118;
const PAINTED_RIDER_SCALE = 0.65;
const PAINTED_RIDER_RESOLUTION = 2;
const GALLOP_STRIDE_DISTANCE = 68;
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
  woods: { sky: 0x3e5670, far: 0x4c7b76, verge: 0x3a6159, road: 0x9d8b76, post: 0x9fdcb2 },
} as const;

const TRAIL_CHECKPOINTS: Record<RiderTrailKey, string> = {
  meadow: RAINBOW_RUN_HUB_LOCATION_ID,
  crystal: CRYSTAL_CUP_HUB_LOCATION_ID,
  woods: WOODS_CUP_HUB_LOCATION_ID,
};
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

export class RiderTrialScene extends Phaser.Scene {
  private trailKey: RiderTrailKey = 'meadow';
  private session: MiniGameSession | null = null;
  private touchControls: RiderTrailTouchControls | null = null;
  private noticeAction: (() => void) | null = null;
  private run = createRiderTrialRun();
  private lane: RiderLane = 0;
  private visualLane = 0;
  private jump = false;
  private duck = false;
  private track: Phaser.GameObjects.Graphics | null = null;
  private unicorn: Phaser.GameObjects.Container | null = null;
  private riderMane: Phaser.GameObjects.Image | null = null;
  private riderNameTag: Phaser.GameObjects.Container | null = null;
  private reduceMotion = false;
  private progress: Phaser.GameObjects.Text | null = null;
  private setSparkles: ((collected: number) => void) | null = null;
  private finishSign: Phaser.GameObjects.Text | null = null;
  private duckCue: Phaser.GameObjects.Text | null = null;
  private hint: Phaser.GameObjects.Text | null = null;
  private notice: Phaser.GameObjects.Container | null = null;
  private readonly ridingActions: readonly RiderTrailAction[] = [
    { name: 'rider-left', label: '‹ Left', press: () => this.steer(-1) },
    { name: 'rider-right', label: 'Right ›', press: () => this.steer(1) },
    {
      name: 'rider-jump',
      label: '↑ Jump',
      press: () => {
        this.jump = true;
      },
    },
    {
      name: 'rider-duck',
      label: '↓ Duck',
      press: () => this.duckKey(),
      release: () => this.releaseDuck(),
    },
  ];

  public constructor() {
    super('RiderTrialScene');
  }

  public preload(): void {
    preloadPaintedUnicornArt(this);
  }

  public create(entry: unknown): void {
    this.data.set(RACE_MUSIC_ACTIVE, false);
    const session = readMiniGameSession(entry);
    this.session = session?.gameId === MINI_GAME_IDS.rainbowRunRacing ? session : null;
    const variantId = this.session
      ? this.session.variantId
      : `rider-trial:${new URLSearchParams(globalThis.location.search).get('trail')}`;
    this.trailKey = getRiderTrailKey(variantId) ?? 'meadow';
    this.touchControls = browserHasRaceTouchCapability() ? new RiderTrailTouchControls() : null;
    const colours = COLOURS[this.trailKey];
    this.cameras.main.setBackgroundColor(colours.sky);
    this.add.circle(944, 119, 52, 0xffe7b2, 0.92);
    this.add.ellipse(245, HORIZON + 4, 760, 240, colours.far, 0.81);
    this.add.ellipse(1080, HORIZON + 8, 810, 257, colours.far, 0.9);
    if (this.trailKey === 'woods') {
      const trees = this.add.graphics();
      for (let index = 0; index < 10; index += 1) {
        const offset = 74 + index * 48;
        const peak = 132 - ((index * 41) % 103);
        for (const x of [CENTRE - offset, CENTRE + offset]) {
          trees.fillStyle(index % 2 ? 0x365b59 : 0x30534e);
          trees.fillTriangle(x, peak, x - 32, HORIZON + 15, x + 32, HORIZON + 15);
        }
      }
    }
    this.track = this.add.graphics();
    const { save } = getBrowserSaveService().loadWithResult({ repairStorage: false });
    const appearance = save
      ? parseUnicornAppearance(save.profile.appearance)
      : DEFAULT_UNICORN_APPEARANCE;
    this.reduceMotion = isReducedMotionEnabled();
    this.riderMane = null;
    this.unicorn = this.createRider(appearance);
    this.unicorn.setName('rider-unicorn');
    this.riderNameTag = createResidentNameTag(
      this,
      normaliseUnicornName(save?.profile.name ?? ''),
      0,
      0xffdb84,
    )
      .setName('rider-name-tag')
      .setDepth(2);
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
    this.setSparkles = createRaceSparkleCounter(
      this,
      1150,
      41,
      RIDER_TRAILS[this.trailKey].sparkles.length,
      'rider-sparkles',
    );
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
    if (!this.touchControls) {
      [88, 253, GAME_WIDTH - 253, GAME_WIDTH - 88].forEach((x, index) => {
        this.addControl(x, 625, this.ridingActions[index]);
      });
      this.addControl(
        110,
        50,
        { ...this.returnAction, name: 'rider-home' },
        {
          ...RIDER_CONTROL_STYLE,
          width: 200,
        },
      );
    }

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
      this.touchControls?.destroy();
      this.touchControls = null;
      this.notice = null;
      this.noticeAction = null;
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
      [{ name: 'rider-start', label: 'Start trail', press: () => this.start() }, this.returnAction],
    );
  }

  private addControl(
    x: number,
    y: number,
    { name, label, press, release }: RiderTrailAction,
    style = RIDER_CONTROL_STYLE,
  ): Phaser.GameObjects.Container {
    const { width, height, tone } = style;
    const button = createRacePlate(this, x, y, width, height, tone, Math.min(26, height / 2))
      .setName(name)
      .setDepth(2);
    button.add(
      createUiText(this, 0, 0, label, {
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

  private get returnAction(): RiderTrailAction {
    const label =
      this.session?.source === 'world'
        ? 'Back to Race Hub'
        : this.session?.source === 'just-games'
          ? 'Back to Just Games'
          : 'Back to Home';
    return { name: 'rider-result-return', label, press: () => this.leave() };
  }

  private leave(): void {
    if (!this.session) {
      this.scene.start('TitleScene');
      return;
    }
    if (this.session.source === 'world') {
      if (this.notice?.name === 'rider-save-error') {
        const checkpoint = getBrowserSaveService().loadWithResult({ repairStorage: false });
        if (checkpoint.save?.profile.currentLocationId !== TRAIL_CHECKPOINTS[this.trailKey]) {
          this.scene.start('TitleScene');
          return;
        }
      }
      setRaceGateReturnSpawn(
        RIDER_CUP_EVENT_IDS[this.trailKey],
        this.session.returnTarget.sceneKey,
      );
    }
    returnFromMiniGame(this, this.session);
  }

  private steer(direction: -1 | 1): void {
    this.lane = Phaser.Math.Clamp(this.lane + direction, -1, 1) as RiderLane;
  }

  private acceptNotice(event: KeyboardEvent): void {
    if (!event.repeat) this.noticeAction?.();
  }

  private showSaveFailure(trail: RiderTrail, status: Exclude<SaveWriteStatus, 'saved'>): void {
    const actions: RiderTrailAction[] = [
      { name: 'rider-save-retry', label: 'Retry save', press: () => this.showTrailFinish(trail) },
      { ...this.returnAction, label: 'Leave without saving' },
    ];
    const message =
      status === 'blocked-newer-version'
        ? `Open the newer version of ${WORLD} to use that save.`
        : 'You can retry saving or leave this result.';
    this.showNotice(
      'Couldn’t save your score',
      `${this.run.collected.length} of ${trail.sparkles.length} sparkles collected. ${message}`,
      actions,
      'rider-save-error',
    );
  }

  private showTrailFinish(trail: RiderTrail): void {
    let result: ReturnType<typeof finishRiderTrail> | null = null;
    let ticketIssuedNow = false;
    if (this.session?.sideEffectPolicy === 'world') {
      const service = getBrowserSaveService();
      const previous = service.loadWithResult({ repairStorage: false });
      if (previous.status === 'blocked-newer-version' || previous.status === 'storage-failed') {
        this.showSaveFailure(trail, previous.status);
        return;
      }
      const save = previous.save ?? service.createNewGame();
      result = finishRiderTrail(save, this.trailKey, this.run.collected.length);
      const invitation = applyGrandFinalInvitation(result.save, 'world');
      ticketIssuedNow = invitation.ticketIssuedNow;
      result = { ...result, save: invitation.save };
      if (result.save !== save) {
        const write = service.saveWithResult(result.save);
        if (write.status !== 'saved') {
          this.showSaveFailure(trail, write.status);
          return;
        }
      }
    }
    if (result?.trophyItemId) {
      this.notice?.destroy();
      this.notice = null;
      this.noticeAction = null;
      this.touchControls?.show([]);
      showRaceCupVictory(
        this,
        result.save,
        this.trailKey,
        () => this.leave(),
        ticketIssuedNow,
        earningsLabel(result.amount, result.firstWin),
      );
      return;
    }
    const cupMessage = ticketIssuedNow
      ? '\nGrand Final Express Ticket earned! Visit Starlight Station.'
      : result && getRainbowCupPoints(result.save, this.trailKey).complete
        ? '\nSee the podium at the Cup board.'
        : '';
    const retry = { name: 'rider-result-retry', label: 'Race again', press: () => this.start() };
    const back = this.returnAction;
    this.showNotice(
      result ? `Trail cleared!  +${formatShimmers(result.amount)}` : 'Trail cleared!',
      `${this.run.collected.length} of ${trail.sparkles.length} sparkles collected. ${this.isPerfectFinish() ? 'Perfect trail!' : result?.firstWin ? 'First win!' : 'Try for them all!'}${cupMessage}`,
      this.isPerfectFinish() ? [back, retry] : [retry, back],
      'rider-clear',
    );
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
    this.noticeAction = null;
    this.lane = 0;
    this.visualLane = 0;
    this.jump = false;
    this.duck = false;
    this.run = createRiderTrialRun('riding');
    const [left, right, jump, duck] = this.ridingActions;
    this.touchControls?.showRiding([left, right], [duck, jump], {
      ...this.returnAction,
      name: 'rider-home',
    });
    this.data.set(RACE_MUSIC_ACTIVE, true);
  }

  private showNotice(
    title: string,
    description: string,
    actions: readonly RiderTrailAction[],
    name = 'rider-notice',
  ): void {
    this.notice?.destroy();
    this.noticeAction = actions[0].press;
    const stacked = actions.length > 1 && this.run.outcome === 'clear';
    const touch = this.touchControls;
    const panel = createRacePlate(
      this,
      CENTRE,
      stacked ? 315 : 300,
      630,
      touch ? 200 : stacked ? 330 : 266,
      'plum',
    )
      .setDepth(12)
      .setName(name);
    panel.add([
      createUiText(this, 0, touch ? -45 : stacked ? -94 : -81, title, {
        color: '#fff8ed',
        fontSize: '36px',
        fontStyle: 'bold',
      }).setOrigin(0.5),
      createUiText(this, 0, touch ? 23 : stacked ? -28 : -11, description, {
        color: '#f1e1fa',
        fontSize: '20px',
        align: 'center',
        wordWrap: { width: 530 },
      }).setOrigin(0.5),
    ]);
    if (touch) {
      touch.show(actions);
    } else if (stacked) {
      const primaryY = 38;
      const secondaryY =
        primaryY +
        (PRIMARY_RESULT_STYLE.height + SECONDARY_RESULT_STYLE.height) / 2 +
        UI_DESIGN_TOKENS.spacing.lgPx;
      for (const [index, action] of actions.entries()) {
        panel.add(
          this.addControl(
            0,
            index === 0 ? primaryY : secondaryY,
            action,
            index === 0 ? PRIMARY_RESULT_STYLE : SECONDARY_RESULT_STYLE,
          ),
        );
      }
    } else {
      panel.add(this.addControl(0, 65, actions[0]));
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
        this.showNotice('Try the trail again', advice, [
          { name: 'rider-start', label: 'Try again', press: () => this.start() },
          this.returnAction,
        ]);
      } else if (this.run.outcome === 'clear') {
        this.showTrailFinish(trail);
      }
    }
    this.jump = false;
    const laneStep = delta / LANE_CHANGE_MS;
    this.visualLane += Phaser.Math.Clamp(this.lane - this.visualLane, -laneStep, laneStep);
    this.updateRiderPresentation();
    this.progress?.setText(`${Math.floor((this.run.distance / trail.distance) * 100)}% complete`);
    this.setSparkles?.(this.run.collected.length);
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
        if (
          this.trailKey === 'woods' &&
          Math.round((distance + this.run.distance) / 72) % 3 === 0
        ) {
          track.fillStyle(0xffda82, 0.23).fillCircle(x, y - 36 * scale, 30 * scale);
          track
            .fillStyle(0xffe69e)
            .fillRoundedRect(x - 6 * scale, y - 46 * scale, 12 * scale, 20 * scale, 3 * scale);
        }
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

  private updateRiderPresentation(): void {
    const unicorn = this.unicorn;
    if (!unicorn) return;
    const jumpArc = Math.sin((Math.PI * this.run.jumpRemaining) / 0.9);
    const { x } = project(0, this.visualLane);
    const ducking = this.duck && this.run.jumpRemaining === 0;
    const animate = !this.reduceMotion && this.run.outcome === 'riding';
    const stride = (this.run.distance * Math.PI * 2) / GALLOP_STRIDE_DISTANCE;
    const strideWeight = animate ? (1 - jumpArc) ** 2 * (ducking ? 0.45 : 1) : 0;
    const reach = Math.sin(stride);
    // The neck stretches forward on the downbeat and gathers on the rebound.
    const bob = (5 * reach + 2.5 * Math.sin(2 * stride - 0.6)) * strideWeight;
    const lean = animate ? (this.lane - this.visualLane) * 0.055 : 0;
    const tilt = lean + 0.022 * Math.sin(stride - 0.8) * strideWeight;
    const y = RIDER_Y + (ducking ? 43 : 0) - 88 * jumpArc + bob;
    const stretch = (ducking ? 0.94 : 1) - 0.026 * reach * strideWeight;
    unicorn.setPosition(x, y).setScale(1, stretch).setRotation(tilt);
    // Pin the mane at the poll so the loose hair follows a fraction of a stride later.
    this.riderMane?.setRotation(0.075 * Math.sin(stride - 1.3) * strideWeight + lean * 0.7);
    const headHeight = RIDER_HEAD_OFFSET * stretch;
    const headX = x + headHeight * Math.sin(tilt);
    const headY = y - headHeight * Math.cos(tilt);
    this.riderNameTag?.setPosition(headX, headY);
    this.duckCue?.setPosition(headX, headY - 39);
  }

  private createRider(appearance: UnicornAppearance): Phaser.GameObjects.Container {
    const rider = this.add.container(CENTRE, RIDER_Y);
    const art = getPaintedUnicornArt(this);
    if (art) {
      const key = 'painted-trail-player';
      const maneKey = 'painted-trail-mane';
      art.paintUnicornTexture(this, key, appearance, 'rear', PAINTED_RIDER_RESOLUTION);
      art.paintUnicornTexture(this, maneKey, appearance, 'rear-mane', PAINTED_RIDER_RESOLUTION);
      const body = this.add
        .image(0, 0, key)
        .setName('rider-body')
        .setOrigin(0.5, art.PAINTED_TRAIL_BODY_ORIGIN)
        .setScale(PAINTED_RIDER_SCALE);
      this.riderMane = this.add
        .image(
          0,
          art.PAINTED_TRAIL_MANE_OFFSET * PAINTED_RIDER_RESOLUTION * PAINTED_RIDER_SCALE,
          maneKey,
        )
        .setName('rider-mane')
        .setOrigin(0.5, art.PAINTED_TRAIL_MANE_ORIGIN)
        .setScale(PAINTED_RIDER_SCALE);
      return rider.add([body, this.riderMane]);
    }
    const unicorn = this.add.graphics();
    const coat = colourValue(BODY_COLOURS, appearance.bodyColour);
    const mane = colourValue(HAIR_COLOURS, appearance.maneColour);
    for (const side of [-1, 1]) {
      unicorn.fillStyle(0x64365f).fillTriangle(side * 70, 23, side * 66, -60, side * 22, 10);
      unicorn.fillStyle(coat).fillTriangle(side * 61, 12, side * 61, -46, side * 30, 10);
      unicorn.fillStyle(0x77426f, 0.26).fillTriangle(side * 54, 5, side * 57, -31, side * 36, 8);
    }
    unicorn.fillStyle(0x69465c).fillTriangle(-19, 8, 0, -88, 19, 8);
    unicorn.fillStyle(0xffdd89).fillTriangle(-14, 5, 0, -75, 13, 5);
    unicorn.lineStyle(4, 0xc98854, 0.8).lineBetween(-7, -28, 7, -39);
    unicorn.lineBetween(-10, -8, 10, -20);
    unicorn.fillStyle(0x64365f).fillRoundedRect(-91, 42, 182, 123, 34);
    unicorn.fillStyle(coat).fillRoundedRect(-85, 42, 170, 123, 32);
    unicorn.fillStyle(0x64365f).fillEllipse(0, 44, 183, 128);
    unicorn.fillStyle(coat).fillEllipse(0, 45, 171, 116);
    unicorn.fillStyle(mane).fillEllipse(14, 50, 102, 121);
    unicorn.fillStyle(0xfff4ff, 0.2).fillEllipse(21, 49, 66, 101);
    return rider.add(unicorn);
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
