import Phaser from 'phaser';
import { GRAND_FINAL_RACE_ID } from '../../content/r65RaceExpansion';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { returnFromMiniGame } from '../minigames/MiniGameLauncher';
import { type MiniGameSession, readMiniGameSession } from '../minigames/MiniGameSession';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import {
  BODY_COLOURS,
  colourValue,
  parseUnicornAppearance,
} from '../player/UnicornAppearance';
import { createUnicornAppearanceTexture } from '../player/UnicornAppearanceRenderer';
import { getUnicornProductionTextureKey } from '../player/UnicornProductionArt';
import { canBoardGrandFinalExpress } from '../racing/GrandFinalProgression';
import {
  GRAND_PRIX_LENGTH,
  KART_VIEW_DISTANCE,
  projectKartRoad,
} from '../racing/GrandFinalKart';
import {
  drawGrandFinalSideTrack,
  drawGrandPrixKart,
  drawGrandPrixRoad,
} from '../racing/GrandFinalRaceArt';
import { applyGrandFinalResult } from '../racing/GrandFinalResult';
import {
  createGrandFinalRun,
  getGrandFinalStandings,
  GRAND_FINAL_LENGTH,
  GRAND_FINAL_STEP,
  grandFinalProgress,
  stepGrandFinal,
  type GrandFinalDiscipline,
  type GrandFinalRun,
} from '../racing/GrandFinalRun';
import { ensurePaintedRacerFrames } from '../racing/PaintedRaceRacers';
import { formatRacePlace } from '../racing/RaceCompetition';
import { createRacePlate } from '../racing/RaceInterface';
import { getBrowserSaveService } from '../save/browserSaveService';
import { createUiActionHitTarget, createUiText } from '../ui/UiPrimitives';
import { GRAND_FINAL_VENUE_LOCATION_ID } from '../world/GrandFinalLocation';
import { defineSceneContract } from './SceneCompositionContract';
import { bindSceneLifecycle } from './SceneLifecycleScope';

export const GRAND_FINAL_RACE_CONTRACT = defineSceneContract({
  key: 'GrandFinalRaceScene',
  category: 'race',
  loadBoundary: 'on-demand',
  audioContext: 'activity',
  persistence: 'return-payload',
  spawnReturn: 'return-payload',
  shell: 'none',
  interaction: 'scene-owned',
  responsive: 'touch-adaptive',
  teardown: 'scene-lifecycle-scope',
  testTags: ['racing', 'grand-final', 'touch', 'mini-game'],
});

type Text = Phaser.GameObjects.Text;
type Control = 'left' | 'right' | 'trick';
const STAGE_NAMES = { gallop: '1 · Valley Gallop', surf: '2 · Ocean Crossing', kart: '3 · Grand Prix' };
const PRACTICE_NAME = 'Grand Prix · Practice';

export class GrandFinalRaceScene extends Phaser.Scene {
  private session: MiniGameSession | null = null;
  private run: GrandFinalRun = createGrandFinalRun();
  private stage: GrandFinalDiscipline = 'gallop';
  private track!: Phaser.GameObjects.Graphics;
  private cars!: Phaser.GameObjects.Graphics;
  private sprites: Phaser.GameObjects.Sprite[] = [];
  private racerLabels: Text[] = [];
  private title!: Text;
  private place!: Text;
  private timeText!: Text;
  private instruction!: Text;
  private progress!: Phaser.GameObjects.Rectangle;
  private controls: Record<Control, { label: Text; hit: Phaser.GameObjects.Rectangle; plate: Phaser.GameObjects.Container }> | null = null;
  private touches = new Map<number, Control>();
  private keys: Phaser.Input.Keyboard.Key[] = [];
  private pauseText!: Text;
  private paused = false;
  private countdown = 3;
  private accumulator = 0;
  private cue = 0;
  private jumpQueued = false;
  private trickQueued = false;
  private resultSaved = false;
  private saveFailed = false;
  private resultShown = false;
  private resultPanel: Phaser.GameObjects.Container | null = null;
  private playerName = 'You';
  private tint = 0xbc8ad0;
  private kartOnly = false;

  public constructor() {
    super(GRAND_FINAL_RACE_CONTRACT.key);
  }

  public preload(): void {
    preloadPaintedUnicornArt(this);
  }

  public create(data: unknown): void {
    const session = readMiniGameSession(data);
    if (
      !session ||
      session.gameId !== MINI_GAME_IDS.rainbowRunRacing ||
      session.variantId !== GRAND_FINAL_RACE_ID
    ) {
      this.scene.start('TitleScene');
      return;
    }
    this.session = session;
    const loaded = getBrowserSaveService().loadWithResult({ repairStorage: false });
    if (
      session.sideEffectPolicy === 'world' &&
      (loaded.status !== 'loaded' ||
        loaded.save.profile.currentLocationId !== GRAND_FINAL_VENUE_LOCATION_ID ||
        !canBoardGrandFinalExpress(loaded.save))
    ) {
      returnFromMiniGame(this, session);
      return;
    }
    this.kartOnly =
      session.sideEffectPolicy === 'sandbox' &&
      (data as { kartOnly?: boolean } | undefined)?.kartOnly === true;
    const appearance = parseUnicornAppearance(loaded.status === 'loaded' ? loaded.save.profile.appearance : {});
    this.playerName = loaded.status === 'loaded' ? loaded.save.profile.name ?? 'You' : 'You';
    this.tint = colourValue(BODY_COLOURS, appearance.bodyColour);
    this.run = createGrandFinalRun(this.playerName, this.tint, this.kartOnly);
    this.stage = this.run.racers[0].discipline;
    this.paused = false;
    this.countdown = 3;
    this.accumulator = 0;
    this.cue = 0;
    this.resultSaved = false;
    this.saveFailed = false;
    this.resultShown = false;
    this.resultPanel = null;
    this.touches.clear();
    const scope = bindSceneLifecycle(this.events);
    const audio = getVerticalSliceAudio();
    audio.enterScene('RaceScene', true);
    scope.own(() => audio.leaveScene('RaceScene'));

    this.track = this.add.graphics().setDepth(0).setName('grand-final-track');
    this.cars = this.add.graphics().setDepth(5).setName('grand-final-vehicles');
    const playerTexture = createUnicornAppearanceTexture(this, 'grand-final-player', appearance);
    this.sprites = this.run.racers.map((racer, index) =>
      this.add.sprite(300, 530, index === 0 ? playerTexture : ensurePaintedRacerFrames(this, racer.id))
        .setOrigin(0.5, 0.82)
        .setDisplaySize(168, 136)
        .setDepth(8 + index)
        .setName(`grand-final-racer:${racer.id}`),
    );
    this.racerLabels = this.run.racers.map((racer) =>
      createUiText(this, 300, 415, racer.name, {
        color: '#fff5dc',
        backgroundColor: '#503963',
        fontSize: '16px',
        fontStyle: 'bold',
        padding: { x: 9, y: 4 },
      }).setOrigin(0.5).setDepth(20),
    );

    createRacePlate(this, 640, 50, 570, 70, 'plum').setDepth(40);
    this.title = createUiText(this, 640, 37, '', { color: '#fff4d9', fontSize: '25px', fontStyle: 'bold' })
      .setOrigin(0.5).setDepth(41).setName('grand-final-discipline');
    this.add.rectangle(640, 71, 480, 8, 0x382e51).setDepth(41);
    this.progress = this.add.rectangle(400, 71, 1, 8, 0xeac26e).setOrigin(0, 0.5).setDepth(42);
    createRacePlate(this, 132, 51, 205, 66, 'purple').setDepth(40);
    this.place = createUiText(this, 132, 51, '1st / 4', { color: '#fff4d9', fontSize: '28px', fontStyle: 'bold' })
      .setOrigin(0.5).setDepth(41).setName('grand-final-place');
    createRacePlate(this, 1110, 51, 210, 66, 'plum').setDepth(40);
    this.timeText = createUiText(this, 1110, 51, '0:00', { color: '#fff4d9', fontSize: '26px', fontStyle: 'bold' })
      .setOrigin(0.5).setDepth(41).setName('grand-final-time');

    this.instruction = createUiText(this, 640, 119, '', {
      color: '#fff6dd', backgroundColor: '#49345d', fontSize: '20px',
      padding: { x: 18, y: 8 }, align: 'center',
    }).setOrigin(0.5).setDepth(43).setName('grand-final-instruction');
    this.add.rectangle(640, 670, 1280, 100, 0x382c52, 0.85).setDepth(35);
    this.controls = {
      left: this.control('left', 145, 665),
      right: this.control('right', 1135, 665),
      trick: this.control('trick', 640, 665),
    };
    createRacePlate(this, 480, 665, 132, 58, 'plum').setDepth(40);
    this.pauseText = createUiText(this, 480, 665, 'Pause', { color: '#fff4d9', fontSize: '19px', fontStyle: 'bold' })
      .setOrigin(0.5).setDepth(41);
    createUiActionHitTarget(this, 480, 665, 132, 58, 'grand-final-pause')
      .setDepth(42).on('pointerup', () => this.togglePause());
    createRacePlate(this, 800, 665, 132, 58, 'plum').setDepth(40);
    createUiText(this, 800, 665, 'Leave', { color: '#fff4d9', fontSize: '19px', fontStyle: 'bold' })
      .setOrigin(0.5).setDepth(41);
    createUiActionHitTarget(this, 800, 665, 132, 58, 'grand-final-leave')
      .setDepth(42).on('pointerup', () => this.leave());

    const keyboard = this.input.keyboard;
    this.keys = keyboard ? [
      keyboard.addKey('LEFT', true), keyboard.addKey('RIGHT', true),
      keyboard.addKey('A'), keyboard.addKey('D'), keyboard.addKey('SPACE', true),
      keyboard.addKey('UP', true), keyboard.addKey('X'),
    ] : [];
    const jump = (event: KeyboardEvent) => { if (!event.repeat) this.jumpQueued = true; };
    const trick = (event: KeyboardEvent) => { if (!event.repeat) this.trickQueued = true; };
    const pause = (event: KeyboardEvent) => { if (!event.repeat) this.togglePause(); };
    keyboard?.on('keydown-SPACE', jump);
    keyboard?.on('keydown-UP', jump);
    keyboard?.on('keydown-X', trick);
    keyboard?.on('keydown-ESC', pause);
    const release = (pointer: Phaser.Input.Pointer) => this.touches.delete(pointer.id);
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);
    if (this.input.manager.pointersTotal < 3) this.input.addPointer(3 - this.input.manager.pointersTotal);
    const blur = () => {
      this.clearInput();
      if (!this.resultShown) {
        this.paused = true;
        this.pauseText.setText('Resume');
      }
    };
    const visibility = () => { if (document.hidden) blur(); };
    window.addEventListener('blur', blur);
    document.addEventListener('visibilitychange', visibility);
    this.scale.on('resize', this.clearInput, this);
    scope.own(() => {
      keyboard?.off('keydown-SPACE', jump);
      keyboard?.off('keydown-UP', jump);
      keyboard?.off('keydown-X', trick);
      keyboard?.off('keydown-ESC', pause);
      this.input.off('pointerup', release);
      this.input.off('pointerupoutside', release);
      window.removeEventListener('blur', blur);
      document.removeEventListener('visibilitychange', visibility);
      this.scale.off('resize', this.clearInput, this);
      this.clearInput();
      this.keys = [];
      this.controls = null;
      this.session = null;
    });
    this.changeStage();
    this.renderRace();
  }

  private control(control: Control, x: number, y: number) {
    const width = control === 'trick' ? 146 : 230;
    const plate = createRacePlate(this, x, y, width, 74, 'purple').setDepth(40);
    const label = createUiText(this, x, y, '', { color: '#fff5de', fontSize: '24px', fontStyle: 'bold' })
      .setOrigin(0.5).setDepth(41);
    const hit = createUiActionHitTarget(this, x, y, width, 74, `grand-final-control:${control}`).setDepth(42);
    hit.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.paused || this.resultShown) return;
      this.touches.set(pointer.id, control);
      if (control === 'right' && this.stage !== 'kart') this.jumpQueued = true;
      if (control === 'trick') this.trickQueued = true;
      plate.setScale(0.97);
    });
    const release = (pointer: Phaser.Input.Pointer) => {
      this.touches.delete(pointer.id);
      plate.setScale(1);
    };
    hit.on('pointerup', release).on('pointerout', release).on('pointerupoutside', release);
    return { label, hit, plate };
  }

  private clearInput(): void {
    this.touches.clear();
    for (const control of Object.values(this.controls ?? {})) control.plate.setScale(1);
    this.jumpQueued = false;
    this.trickQueued = false;
    for (const key of this.keys) key.reset();
  }

  private togglePause(): void {
    if (this.resultShown) return;
    if (this.saveFailed) {
      this.saveFailed = false;
      this.saveResult();
      if (this.saveFailed) return;
    }
    this.paused = !this.paused;
    this.pauseText.setText(this.paused ? 'Resume' : 'Pause');
    this.clearInput();
    this.accumulator = 0;
  }

  private changeStage(): void {
    this.stage = this.run.racers[0].discipline;
    this.clearInput();
    this.cue = 2.8;
    this.title.setText(this.kartOnly ? PRACTICE_NAME : STAGE_NAMES[this.stage]);
    if (!this.controls) return;
    this.controls.left.label.setText(this.stage === 'kart' ? '← Steer left' : this.stage === 'surf' ? 'Surf →' : 'Gallop →');
    this.controls.right.label.setText(this.stage === 'kart' ? 'Steer right →' : 'Jump ↑');
    this.controls.trick.label.setText(this.stage === 'surf' ? 'Trick ✦' : '');
    this.controls.trick.hit.setVisible(this.stage === 'surf');
    this.controls.trick.plate.setVisible(this.stage === 'surf');
    this.controls.trick.label.setVisible(this.stage === 'surf');
    if (this.stage === 'surf') this.controls.trick.hit.setInteractive({ useHandCursor: true });
    else this.controls.trick.hit.disableInteractive();
  }

  public update(_time: number, delta: number): void {
    if (!this.session || this.resultShown) return;
    const elapsed = Math.min(0.12, Math.max(0, delta / 1000));
    if (!this.paused) {
      if (this.countdown > 0) {
        this.countdown = Math.max(0, this.countdown - elapsed);
      } else {
        this.accumulator += elapsed;
        const held = [...this.touches.values()];
        const down = (index: number) => this.keys[index]?.isDown ?? false;
        const steer =
          (Number(down(1) || down(3) || held.includes('right')) -
          Number(down(0) || down(2) || held.includes('left')));
        while (this.accumulator >= GRAND_FINAL_STEP) {
          this.accumulator -= GRAND_FINAL_STEP;
          this.run = stepGrandFinal(this.run, {
            throttle: down(1) || down(3) || held.includes('left') ? 1 : 0,
            jump: this.jumpQueued,
            trick: this.trickQueued,
            steer,
          });
          this.jumpQueued = false;
          this.trickQueued = false;
          if (this.stage !== this.run.racers[0].discipline) {
            this.changeStage();
            this.accumulator = 0;
            break;
          }
        }
        this.cue = Math.max(0, this.cue - elapsed);
      }
    }
    this.renderRace();
    if (this.run.racers[0].finishTimeSeconds !== null && !this.resultSaved && !this.saveFailed) this.saveResult();
    if (
      this.run.racers.every((racer) => racer.finishTimeSeconds !== null) &&
      this.resultSaved
    ) this.showResults();
  }

  private renderRace(): void {
    const player = this.run.racers[0];
    const rank = getGrandFinalStandings(this.run).find(({ racer }) => racer.id === 'player')?.place ?? 1;
    this.place.setText(`${formatRacePlace(rank)} / 4`);
    const seconds = Math.floor(player.finishTimeSeconds ?? this.run.elapsedSeconds);
    this.timeText.setText(`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`);
    const fraction = this.kartOnly ? player.kart.progress / GRAND_PRIX_LENGTH : grandFinalProgress(player) / GRAND_FINAL_LENGTH;
    this.progress.setDisplaySize(Math.max(1, 480 * fraction), 8);
    const hint = this.stage === 'kart'
      ? 'Automatic acceleration · steer with ← / → or touch · aim for turquoise boosts'
      : this.stage === 'surf'
        ? 'Hold → / D or Surf · Space to jump · X for an airborne trick'
        : 'Hold → / D or Gallop · Space to jump over hurdles';
    this.instruction.setText(
      this.saveFailed ? 'Could not save your result. Tap Retry.' : this.paused ? 'Paused' : this.countdown > 0 ? `Ready… ${Math.ceil(this.countdown)}`
        : player.finishTimeSeconds !== null ? 'Finished! Waiting for the other racers…'
        : this.cue > 0 ? hint : this.stage === 'kart'
          ? player.kart.offRoad ? 'Steer back onto the road!' : player.kart.boostSeconds > 0 ? 'BOOST!' : 'Grand Prix'
          : hint,
    );
    this.cars.clear();
    if (this.stage === 'kart') {
      drawGrandPrixRoad(this.track, player.kart);
      for (const sprite of this.sprites) sprite.setVisible(false);
      for (const label of this.racerLabels) label.setVisible(false);
      const rivals = this.run.racers.slice(1).filter((racer) =>
        racer.discipline === 'kart' && racer.kart.progress >= player.kart.progress &&
        racer.kart.progress - player.kart.progress <= KART_VIEW_DISTANCE,
      ).sort((a, b) => b.kart.progress - a.kart.progress);
      for (const rival of rivals) {
        const point = projectKartRoad(player.kart, rival.kart.progress, rival.kart.lateral);
        const s = Math.max(0.11, point.scale * 0.8);
        drawGrandPrixKart(this.cars, point.x, point.y, s, rival.tint, rival.kart.boostSeconds > 0);
        const label = this.racerLabels[this.run.racers.indexOf(rival)];
        label.setPosition(point.x, point.y - 180 * s).setScale(Math.max(0.64, point.scale)).setVisible(true);
      }
      drawGrandPrixKart(this.cars, 640, 612, 1.25, player.tint, player.kart.boostSeconds > 0);
      return;
    }
    drawGrandFinalSideTrack(this.track, player, this.run.elapsedSeconds);
    for (const [index, racer] of this.run.racers.entries()) {
      const sprite = this.sprites[index];
      const label = this.racerLabels[index];
      const x = 300 + racer.run.movement.progress - player.run.movement.progress;
      const visible = racer.discipline === player.discipline && x > -130 && x < 1410;
      sprite.setVisible(visible);
      label.setVisible(visible);
      if (!visible) continue;
      const movement = racer.run.movement;
      const ground = 530 + [0, -25, 19, 38][index];
      const y = ground + movement.jumpOffset;
      const key = index === 0 ? 'grand-final-player' : `painted-${racer.id}`;
      const pose = !movement.grounded ? 'celebrate' : racer.run.forwardControlMultiplier > 0
        ? Math.floor(this.run.elapsedSeconds * 10) % 2 ? 'gallop-a' : 'gallop-b' : 'idle';
      sprite.setTexture(getUnicornProductionTextureKey(key, this.stage === 'surf' ? 'idle' : pose));
      sprite.setPosition(x, y).setDisplaySize(168, 136).setAngle(racer.run.surf?.angle ?? 0);
      label.setPosition(x, y - 121).setScale(1);
      if (this.stage === 'surf') {
        this.cars.fillStyle(0x24576c).fillEllipse(x, y + 9, 151, 20);
        this.cars.fillStyle(racer.tint).fillEllipse(x, y + 3, 146, 15);
        this.cars.fillStyle(0xfff2c9).fillEllipse(x, y + 1, 102, 5);
      }
    }
  }

  private saveResult(): void {
    if (!this.session) return;
    if (this.session.sideEffectPolicy === 'sandbox') {
      this.resultSaved = true;
      return;
    }
    const service = getBrowserSaveService();
    const loaded = service.loadWithResult({ repairStorage: false });
    const result = loaded.status === 'loaded' ? applyGrandFinalResult(loaded.save, this.run, 'world') : null;
    if (result && service.saveWithResult(result.save).status === 'saved') {
      this.resultSaved = true;
    } else {
      this.paused = true;
      this.saveFailed = true;
      this.instruction.setText('Could not save your result. Resume to retry.');
      this.pauseText.setText('Retry');
    }
  }

  private showResults(): void {
    this.resultShown = true;
    this.clearInput();
    const standings = getGrandFinalStandings(this.run);
    const winner = standings[0].racer.id === 'player';
    const root = this.add.container(0, 0).setDepth(100).setName('grand-final-results');
    this.resultPanel = root;
    root.add(this.add.rectangle(640, 360, 1280, 720, 0x2b2146, 0.93));
    root.add(createRacePlate(this, 640, 102, 700, 96, 'gold'));
    root.add(createUiText(this, 640, 102, winner ? 'Grand Champion!' : 'Grand Final complete!', {
      color: '#493052', fontSize: '40px', fontStyle: 'bold',
    }).setOrigin(0.5));
    for (const [index, { racer, place }] of standings.entries()) {
      const y = 212 + index * 75;
      root.add(createRacePlate(this, 640, y, 650, 62, racer.id === 'player' ? 'gold' : 'plum'));
      root.add(createUiText(this, 640, y, `${formatRacePlace(place)}  ·  ${racer.name}  ·  ${racer.finishTimeSeconds?.toFixed(1)} s`, {
        color: racer.id === 'player' ? '#493052' : '#fff1d5', fontSize: '24px', fontStyle: 'bold',
      }).setOrigin(0.5));
    }
    root.add(createUiText(this, 640, 514,
      this.session?.sideEffectPolicy === 'world'
        ? winner ? 'Grand Champion Trophy and your own Unicart earned!' : 'Your Grand Final result is saved. Race again any time.'
        : 'Practice complete · no Adventure rewards granted',
      { color: '#fff2ce', fontSize: '23px', align: 'center' },
    ).setOrigin(0.5));
    for (const [x, text, callback] of [
      [460, 'Race again', () => this.retry()],
      [820, 'Return', () => this.leave()],
    ] as const) {
      root.add(createRacePlate(this, x, 610, 250, 72, 'purple'));
      root.add(createUiText(this, x, 610, text, { color: '#fff1d5', fontSize: '25px', fontStyle: 'bold' }).setOrigin(0.5));
      root.add(createUiActionHitTarget(this, x, 610, 250, 72, `grand-final-results:${text}`).on('pointerup', callback));
    }
  }

  private retry(): void {
    this.resultPanel?.destroy();
    this.resultPanel = null;
    this.run = createGrandFinalRun(this.playerName, this.tint, this.kartOnly);
    this.countdown = 3;
    this.paused = false;
    this.accumulator = 0;
    this.resultSaved = false;
    this.saveFailed = false;
    this.resultShown = false;
    this.pauseText.setText('Pause');
    this.changeStage();
    this.renderRace();
  }

  private leave(): void {
    if (this.session) returnFromMiniGame(this, this.session);
  }
}
