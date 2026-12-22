import {
  SHELL_COVE_DISCOVERY_ID,
  TIDE_POOLS_DISCOVERY_ID,
  STAR_DUNES_DISCOVERY_ID,
  MOONLIT_POINT_DISCOVERY_ID,
} from '../../content/r65StarlightBeach';
import {
  makePicture,
  paintPicture,
  PICTURES,
  COLS,
  ROWS,
  CELL,
  type Picture,
} from './CoralPictureHunt';
import Phaser from 'phaser';
import {
  BEACHCOMBING_OUTCOMES,
  type BeachcombingTrail,
} from '../../content/r65RepeatableActivities';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { formatShimmers } from '../economy/formatShimmers';
import { getBrowserSaveService } from '../save/browserSaveService';
import { returnFromMiniGame } from '../minigames/MiniGameLauncher';
import { runMiniGameAdventureEffect } from '../minigames/MiniGameOutcomeGateway';
import { readMiniGameSession, type MiniGameSession } from '../minigames/MiniGameSession';
import { drawEnamel, ENAMEL_INK } from '../ui/UiEnamel';
import { PortraitModalCompanion } from '../ui/PortraitModalCompanion';
import { UI_COLOURS, UI_FONT } from '../ui/uiTheme';
import {
  nextPictureIndex,
  FIRST_PAGE_REWARD,
  REPEAT_PAGE_REWARD,
  getNextBeachcombingTrail,
  getNextSandboxBeachcombingTrail,
  recordCoralBeachcombingTrail,
} from './CoralBeachcombingActivity';

interface CoralBeachcombingSceneData {
  returnScene?: string;
  previewPicture?: number;
}

const LANDMARKS = [
  [SHELL_COVE_DISCOVERY_ID, '🐚', 'Shell Cove', 'North-west'],
  [TIDE_POOLS_DISCOVERY_ID, '🌊', 'Tide Pools', 'By the shore'],
  [STAR_DUNES_DISCOVERY_ID, '⛱️', 'Star Dunes', 'North-east'],
  [MOONLIT_POINT_DISCOVERY_ID, '🌙', 'Moonlit Point', 'Far east'],
] as const;
const ART = 'coral-picture-board';

export class CoralBeachcombingActivityScene extends Phaser.Scene {
  private miniGameSession: MiniGameSession | null = null;
  private returnScene = 'StarlightBeachScene';
  private trail: BeachcombingTrail = 'crab-tracks';
  private picture: Picture | null = null;
  private level = 0;
  private focus = -1;
  private targetLine: Phaser.GameObjects.Text | null = null;
  private observed = new Set<number>();
  private body: Phaser.GameObjects.Container | null = null;
  private noteText: Phaser.GameObjects.Text | null = null;
  private finished = false;
  private receipt: ReturnType<typeof recordCoralBeachcombingTrail> | null = null;
  private portraitCompanion: PortraitModalCompanion | null = null;

  public constructor() {
    super('CoralBeachcombingActivityScene');
  }

  public create(data: CoralBeachcombingSceneData = {}): void {
    this.miniGameSession = readMiniGameSession(data);
    this.returnScene =
      this.miniGameSession?.returnTarget.sceneKey ?? data.returnScene ?? 'StarlightBeachScene';
    this.trail = this.isSandboxSession()
      ? getNextSandboxBeachcombingTrail()
      : getNextBeachcombingTrail(getBrowserSaveService());
    this.picture = null;
    this.level = this.isSandboxSession() ? 0 : nextPictureIndex(getBrowserSaveService());
    this.receipt = null;
    this.observed.clear();
    this.finished = false;

    this.cameras.main.setBackgroundColor('#527f94');
    this.createBackdrop();
    this.portraitCompanion = PortraitModalCompanion.create(
      'coral-beachcombing',
      'Coral’s Beachcombing Notebook',
    );
    this.renderRun();

    const preview = data.previewPicture ?? 0;
    if (Number.isInteger(preview) && preview > 0 && preview <= PICTURES.length) {
      this.level = preview - 1;
      this.startHunt();
    }

    this.input.keyboard?.on('keydown-ESC', this.leaveActivity, this);
    const chooseSpot = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (this.finished) {
        if (event.key === 'Enter') this.restartRun();
        return;
      }
      if (!this.picture) {
        if (event.key === 'Enter') this.startHunt();
        return;
      }
      if (event.key === 'Enter' || event.key === ' ') {
        this.inspect(this.focus);
        return;
      }
      const steps: Record<string, number> = {
        ArrowRight: 1,
        ArrowLeft: -1,
        ArrowDown: COLS,
        ArrowUp: -COLS,
      };
      if (!Object.hasOwn(steps, event.key)) return;
      this.focus =
        this.focus < 0 ? 0 : (this.focus + steps[event.key] + COLS * ROWS) % (COLS * ROWS);
      this.repaint();
    };
    this.input.keyboard?.on('keydown', chooseSpot);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off('keydown-ESC', this.leaveActivity, this);
      this.input.keyboard?.off('keydown', chooseSpot);
      this.portraitCompanion?.destroy();
      this.portraitCompanion = null;
      this.body?.destroy(true);
      this.body = null;
      if (this.textures.exists(ART)) {
        const canvas = (this.textures.get(ART) as Phaser.Textures.CanvasTexture).canvas;
        canvas.remove();
        canvas.removeAttribute('style');
        this.textures.remove(ART);
      }
      this.picture = null;
      this.targetLine = null;
      this.noteText = null;
    });
  }

  private caption(
    x: number,
    y: number,
    text: string,
    size: number,
    color: string = UI_COLOURS.ink,
  ) {
    const label = this.add
      .text(x, y, text, {
        fontFamily: UI_FONT,
        fontSize: size + 'px',
        fontStyle: 'bold',
        color,
        align: 'center',
      })
      .setOrigin(0.5);
    this.body?.add(label);
    return label;
  }

  private createBackdrop(): void {
    const sea = this.add.graphics().setName('wp14-beachcombing-panel');
    sea.fillStyle(0x338fa9).fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    for (const [i, colour] of [0x4bb5be, 0x6bd1c8, 0xaff0da, 0xfff9e8, 0xffdfab].entries()) {
      const y = [84, 235, 395, 475, 492][i];
      sea.fillStyle(colour).fillRect(0, y, GAME_WIDTH, GAME_HEIGHT - y);
      for (let x = -120; x < 1500; x += 184)
        sea.fillEllipse(x + 32 * i, y, 242, 86 + 32 * Math.cos(x / 94 + i));
    }
    for (let i = 0; i < 85; i++) {
      const x = (i * 371) % GAME_WIDTH,
        y = (i * 253) % GAME_HEIGHT;
      if (y > 505) sea.fillStyle(0xe6a46b, 0.52).fillEllipse(x, y, 10, 5);
      else sea.fillStyle(0xffffff, 0.38).fillEllipse(x, y, 12 + (i % 30), 4);
    }
    drawEnamel(sea, 640, 61, 760, 80, 'panel', 40);
    this.caption(640, 59, 'Coral’s Beachcombing Notebook', 36, ENAMEL_INK);
    for (const x of [308, 972]) this.caption(x, 58, '✦', 32, '#ffdf88');
    this.caption(1146, 638, '🐚', 58).setAngle(18);
    this.caption(1198, 677, '⭐', 40).setAngle(-16);
  }

  private renderRun(): void {
    this.body?.destroy(true);
    this.body = this.add.container(0, 0).setDepth(10);
    if (this.finished) {
      this.renderResult();
      return;
    }
    const panel = this.add.graphics();
    this.body.add(panel);
    const sandbox = this.isSandboxSession();
    drawEnamel(panel, 640, 363, 1100, 472, 'pearl', 68);
    const save = sandbox ? null : getBrowserSaveService().load();
    const visits = LANDMARKS.map(([id]) =>
      Boolean(
        save?.collections.discoveryIds.includes(id) || save?.world.uniqueDiscoveryIds.includes(id),
      ),
    );
    const heading = sandbox
      ? 'Picture hunt practice'
      : `My beach walk   ·   ${visits.filter(Boolean).length} / 4`;
    this.caption(640, 170, heading, 32).setName(`wp14-beachcombing-trail:${this.trail}`);
    const hint = sandbox
      ? 'Find the pictures on Coral’s list. Your Adventure Bag stays the same.'
      : 'Walk to these places on Starlight Beach. Coral ticks them off for you!';
    this.caption(640, 213, hint, 22);
    if (!sandbox) {
      LANDMARKS.forEach(([, icon, label, direction], i) => {
        const x = 274 + 244 * i;
        const found = visits[i];
        panel.fillStyle(0xffffff).fillCircle(x, 296, 58);
        panel.fillStyle(found ? 0xa2f2d6 : 0xffdfac).fillCircle(x, 296, 52);
        this.caption(x, 296, icon, 56);
        if (found) {
          panel.fillStyle(0x14715d).fillCircle(x + 40, 258, 21);
          this.caption(x + 40, 258, '✓', 24, '#ffffff');
        }
        this.caption(x, 380, label, 23);
        this.caption(
          x,
          411,
          found ? 'Visited' : direction,
          19,
          found ? '#18604e' : UI_COLOURS.softInk,
        ).setName('coral-visit:' + LANDMARKS[i][0]);
      });
    } else {
      this.caption(640, 299, '🦀    🏖️    🐠    🐚    🪁', 64);
      this.caption(640, 390, 'Ten scenes, from a quiet morning to a midnight festival.', 24);
    }
    drawEnamel(panel, 640, 504, 1000, 110, 'panel', 54);
    const title = `Picture hunt  ·  ${this.level + 1} / ${PICTURES.length}  ·  ${PICTURES[this.level]}`;
    this.caption(523, 485, title, 23, ENAMEL_INK);
    const offer = sandbox
      ? 'Practice only  ·  No rewards'
      : 'Find the hidden objects to earn ' + formatShimmers(REPEAT_PAGE_REWARD);
    this.caption(523, 525, offer, 20, '#ffe4ad').setName('coral-page-offer');
    this.createButton(980, 504, 270, 'Play picture hunt', () => this.startHunt(), 'coral-play');
    this.createButton(640, 636, 280, this.exitLabel(), () => this.leaveActivity(), 'coral-exit');
    this.portraitCompanion?.setHeader(heading, hint);
    this.portraitCompanion?.setCards([
      {
        id: 'page',
        title,
        description: offer,
        badge: sandbox
          ? undefined
          : LANDMARKS.map(
              ([, icon, label, direction], i) =>
                icon + ' ' + label + ' ' + (visits[i] ? '✓' : direction),
            ).join('  ·  '),
      },
    ]);
    this.portraitCompanion?.setActionGroups([
      {
        id: 'menu',
        actions: [
          { id: 'play', label: 'Play picture hunt', onPress: () => this.startHunt() },
          { id: 'back', label: this.exitLabel(), onPress: () => this.leaveActivity() },
        ],
      },
    ]);
  }

  private startHunt(): void {
    if (this.picture) return;
    this.focus = -1;
    this.observed.clear();
    this.picture = makePicture(this.level);
    this.body?.destroy(true);
    this.body = this.add.container(0, 0).setDepth(10);
    const frame = this.add.graphics();
    this.body.add(frame);
    drawEnamel(frame, 640, 332, 1140, 420, 'pearl', 42);
    const texture = this.textures.exists(ART)
      ? (this.textures.get(ART) as Phaser.Textures.CanvasTexture)
      : this.textures.createCanvas(ART, COLS * CELL, ROWS * CELL);
    if (!texture) throw Error('Could not create Coral’s picture');
    this.body.add(this.add.image(640, 332, ART));
    drawEnamel(frame, 640, 581, 860, 64, 'panel', 32);
    this.targetLine = this.caption(640, 581, '', 31, ENAMEL_INK);
    this.createButton(182, 654, 218, '← Notebook', () => this.openBook(), 'coral-book');
    this.noteText = this.caption(
      736,
      654,
      'Tap each hidden object or use the arrows and Enter.',
      21,
    );
    const title = `${this.level + 1} / ${PICTURES.length}   ${PICTURES[this.level]}`;
    drawEnamel(frame, 640, 110, 504, 42, 'gold', 21);
    this.caption(640, 109, title, 21).setName('coral-level');
    this.portraitCompanion?.setCards([]);
    this.portraitCompanion?.setActionGroups([
      {
        id: 'game',
        actions: [{ id: 'book', label: 'Back to notebook', onPress: () => this.openBook() }],
      },
    ]);
    const strip = document.createElement('div');
    strip.style.cssText =
      'overflow-x:auto;border-radius:20px;max-width:100%;touch-action:pan-x pan-y';
    const zoom = document.createElement('div');
    zoom.style.cssText = 'position:relative;width:840px;height:300px';
    strip.append(zoom);
    this.portraitCompanion?.appendCardContent(strip);
    if (this.portraitCompanion) {
      texture.canvas.style.cssText = 'width:100%;height:100%;display:block';
      zoom.append(texture.canvas);
    }
    for (let cell = 0; cell < COLS * ROWS; cell++) {
      const item = this.picture.items.find((o) => o.cell === cell);
      const x = cell % COLS,
        y = Math.floor(cell / COLS);
      const name =
        item && item.target >= 0
          ? 'wp14-beachcombing-spot:' + (item.target + 1)
          : 'coral-cell:' + cell;
      const zone = this.add
        .zone(120 + CELL * x, 172 + CELL * y, CELL, CELL)
        .setInteractive({ useHandCursor: true })
        .setName(name);
      zone.on('pointerdown', () => this.inspect(cell));
      this.body.add(zone);
      if (this.portraitCompanion && item) {
        const button = document.createElement('button');
        button.style.cssText = `position:absolute;background:transparent;border:0;width:60px;height:60px;left:${x * 60}px;top:${y * 60}px`;
        button.setAttribute('aria-label', item.icon);
        button.dataset.mobileModalAction = 'cell-' + cell;
        button.onclick = () => this.inspect(cell);
        zoom.append(button);
      }
    }
    this.repaint();
  }

  private openBook(): void {
    this.picture = null;
    this.renderRun();
  }

  private repaint(): void {
    if (!this.picture) return;
    const texture = this.textures.get(ART) as Phaser.Textures.CanvasTexture;
    paintPicture(texture.context, this.picture, this.observed, this.focus);
    texture.refresh();
    const list = this.picture.targets
      .map((icon, i) => (this.observed.has(i) ? '✓' : icon))
      .join('  ');
    const prompt = `Find   ${list}    ${this.observed.size}/${this.picture.targets.length}`;
    this.targetLine?.setText(prompt).setName('coral-targets');
    this.portraitCompanion?.setHeader(prompt, 'Swipe across the picture and tap each find.');
  }

  private inspect(cell: number): void {
    const picture = this.picture;
    if (!picture || this.finished || cell < 0) return;
    const index = picture.items.find((o) => o.cell === cell)?.target ?? -1;
    if (index < 0 || this.observed.has(index)) {
      this.noteText?.setText(
        index < 0 ? 'Keep looking! Match the pictures on the list.' : 'You already found that one!',
      );
      return;
    }
    this.observed.add(index);
    if (this.observed.size < picture.targets.length) {
      this.noteText?.setText(
        'Found it!  ' + (picture.targets.length - this.observed.size) + ' left to find.',
      );
      this.repaint();
      return;
    }
    this.finished = true;
    try {
      runMiniGameAdventureEffect(this.miniGameSession, 'collection', () => {
        this.receipt = recordCoralBeachcombingTrail(
          getBrowserSaveService(),
          this.trail,
          this.level,
        );
      });
    } catch {
      this.finished = false;
      this.observed.delete(index);
      const retry = 'Could not save this page. Tap the last find to try again.';
      this.noteText?.setText(retry);
      this.portraitCompanion?.setHeader('One left!', retry);
      return;
    }
    this.renderRun();
  }

  private renderResult(): void {
    const sandbox = this.isSandboxSession();
    const progress = this.receipt;
    const reward = progress?.firstCompletion
      ? 'First page bonus  +' + formatShimmers(FIRST_PAGE_REWARD)
      : 'Page complete  +' + formatShimmers(REPEAT_PAGE_REWARD);
    const outcome = BEACHCOMBING_OUTCOMES.find(({ trail }) => trail === this.trail);
    if (!outcome) return;
    const finale = this.level === PICTURES.length - 1;
    const headline = finale ? 'All ten pictures complete!' : `Level ${this.level + 1} complete!`;
    const next = finale ? 'Play again' : 'Next picture';
    const panel = this.add.graphics();
    this.body?.add(panel);
    drawEnamel(panel, 640, 358, 856, 462, 'pearl', 86);
    drawEnamel(panel, 640, 194, 124, 124, 'gold', 62);
    this.caption(640, 194, outcome.icon, 74);
    for (const x of [502, 778]) this.caption(x, 200, '✦', 46, '#995aac');
    this.caption(640, 292, headline, 34).setName('wp14-beachcombing-result');
    const summaryText = sandbox
      ? 'Practice note complete. Nothing living was taken, and your adventure notebook stays unchanged.'
      : progress?.newOutcome
        ? 'New discovery! ' + outcome.name
        : 'You found everything in ' + PICTURES[this.level] + '!';
    this.caption(640, 345, summaryText, 22).setWordWrapWidth(765);
    if (progress) {
      this.caption(
        640,
        383,
        `Notebook: ${progress.completedOutcomeCount}/${progress.totalOutcomeCount} pages discovered.`,
        20,
      );
      drawEnamel(panel, 640, 443, 506, 60, 'gold', 30);
      this.caption(640, 443, reward, 25).setName('coral-page-receipt');
    } else this.caption(640, 437, 'Practice page complete!', 28);
    this.createButton(500, 520, 260, next, () => this.restartRun(), 'coral-next-page');
    this.createButton(780, 520, 260, this.resultExitLabel(), () => this.leaveActivity());

    this.portraitCompanion?.setHeader(headline, sandbox ? 'Practice note complete.' : reward);
    this.portraitCompanion?.setCards([
      {
        id: 'result',
        title: 'Coral’s note',
        description: summaryText,
        badge: sandbox
          ? 'Practice only • adventure notebook unchanged'
          : `Notebook: ${progress?.completedOutcomeCount ?? 0}/${progress?.totalOutcomeCount ?? 0} pages discovered.`,
      },
    ]);
    this.portraitCompanion?.setActionGroups([
      {
        id: 'result-actions',
        actions: [
          { id: 'again', label: next, onPress: () => this.restartRun() },
          { id: 'back', label: this.resultExitLabel(), onPress: () => this.leaveActivity() },
        ],
      },
    ]);
  }

  private restartRun(): void {
    this.trail = this.isSandboxSession()
      ? getNextSandboxBeachcombingTrail(this.trail)
      : getNextBeachcombingTrail(getBrowserSaveService(), this.trail);
    this.receipt = null;
    this.observed.clear();
    this.finished = false;
    this.level = (this.level + 1) % PICTURES.length;
    this.picture = null;
    this.startHunt();
  }

  private isSandboxSession(): boolean {
    return this.miniGameSession?.sideEffectPolicy === 'sandbox';
  }

  private exitLabel(): string {
    return this.miniGameSession?.source === 'just-games' ? '← Back to Games' : '← Back to Beach';
  }

  private resultExitLabel(): string {
    return this.miniGameSession?.source === 'just-games' ? '✓ Back to Games' : '✓ Back to Beach';
  }

  private createButton(
    x: number,
    y: number,
    width: number,
    labelText: string,
    onPress: () => void,
    name?: string,
  ): void {
    const frame = this.add.graphics();
    this.body?.add(frame);
    const paint = (hover: boolean) =>
      drawEnamel(
        frame.clear(),
        x,
        y,
        width,
        60,
        name === 'coral-play' ? 'gold' : hover ? 'plum' : 'panel',
        30,
        hover,
      );
    paint(false);
    this.caption(x, y, labelText, 21, name === 'coral-play' ? UI_COLOURS.ink : ENAMEL_INK);
    const button = this.add.zone(x, y, width, 60).setInteractive({ useHandCursor: true });
    if (name) button.setName(name);
    button
      .on('pointerover', () => paint(true))
      .on('pointerout', () => paint(false))
      .on('pointerdown', onPress);
    this.body?.add(button);
  }

  private leaveActivity(): void {
    if (this.miniGameSession) {
      returnFromMiniGame(this, this.miniGameSession);
      return;
    }

    this.scene.stop();
    if (this.game.scene.isPaused(this.returnScene)) {
      this.game.scene.resume(this.returnScene);
    } else if (!this.game.scene.isActive(this.returnScene)) {
      this.game.scene.start(this.returnScene);
    }
  }
}
