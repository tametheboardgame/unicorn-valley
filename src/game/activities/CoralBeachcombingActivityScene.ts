import { playActivitySfx } from '../audio/ActivityAudio';
import { createPaintedCanvasTexture } from '../visual/PaintedCanvasTexture';
import {
  SHELL_COVE_DISCOVERY_ID,
  TIDE_POOLS_DISCOVERY_ID,
  STAR_DUNES_DISCOVERY_ID,
  MOONLIT_POINT_DISCOVERY_ID,
} from '../../content/r65StarlightBeach';
import {
  makePicture,
  findClue,
  pictureGoal,
  paintPicture,
  PICTURES,
  WIDTH,
  HEIGHT,
  BOARD_HEIGHT,
  hitSize,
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
  private parked = new Map<number, { picture: Picture; observed: Set<number> }>();
  private practiceWins = new Set<number>();
  private focus = -1;
  private art: HTMLImageElement | null = null;
  private phoneBoard: HTMLCanvasElement | null = null;
  private phoneList: HTMLCanvasElement | null = null;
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
    this.parked.clear();
    this.practiceWins.clear();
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
    const rotate = () => {
      const next = PortraitModalCompanion.create(
        'coral-beachcombing',
        'Coral’s Beachcombing Notebook',
      );
      if (Boolean(next) === Boolean(this.portraitCompanion)) {
        next?.destroy();
        return;
      }
      this.portraitCompanion?.destroy();
      this.portraitCompanion = next;
      this.phoneBoard = null;
      this.phoneList = null;
      if (!this.picture || this.finished) {
        this.renderRun();
        return;
      }
      // Keep the exact shuffled page, highlights and keyboard focus on rotation.
      this.huntActions();
      if (this.art) {
        this.body?.destroy(true);
        this.body = this.add.container(0, 0).setDepth(10);
        this.createButton(163, 663, 218, '← Notebook', () => this.openBook(), 'coral-book');
        this.drawHunt(this.picture);
      }
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, rotate);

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
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
          this.changePicture(event.key === 'ArrowLeft' ? -1 : 1);
        if (event.key === 'Enter') this.startHunt();
        return;
      }
      if (event.key.toLowerCase() === 'h') {
        this.showHint();
        return;
      }
      if (event.key === 'Enter' || event.key === ' ') {
        if (this.focus >= 0) {
          const x = this.focus % WIDTH,
            y = Math.floor(this.focus / WIDTH);
          this.inspect(
            this.picture.targets.findIndex(
              (item) =>
                Math.abs(item.x - x) <= hitSize(item.size) / 2 &&
                Math.abs(item.y - y) <= hitSize(item.size) / 2,
            ),
          );
        }
        return;
      }
      const steps: Record<string, [number, number]> = {
        ArrowRight: [36, 0],
        ArrowLeft: [-36, 0],
        ArrowDown: [0, 36],
        ArrowUp: [0, -36],
      };
      if (!Object.hasOwn(steps, event.key)) return;
      const [dx, dy] = steps[event.key];
      const x = this.focus < 0 ? WIDTH / 2 : this.focus % WIDTH,
        y = this.focus < 0 ? HEIGHT / 2 : Math.floor(this.focus / WIDTH);
      this.focus =
        Math.max(0, Math.min(WIDTH - 1, x + dx)) +
        WIDTH * Math.max(0, Math.min(HEIGHT - 1, y + dy));
      this.repaint();
    };
    this.input.keyboard?.on('keydown', chooseSpot);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, rotate);
      this.input.keyboard?.off('keydown-ESC', this.leaveActivity, this);
      this.input.keyboard?.off('keydown', chooseSpot);
      this.portraitCompanion?.destroy();
      this.portraitCompanion = null;
      this.body?.destroy(true);
      this.body = null;
      if (this.textures.exists(ART)) this.textures.remove(ART);
      this.picture = null;
      this.art = null;
      this.phoneBoard = null;
      this.phoneList = null;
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
      this.createButton(282, 312, 194, '‹ Previous', () => this.changePicture(-1), 'coral-prev');
      this.createButton(998, 312, 194, 'Next ›', () => this.changePicture(1), 'coral-next');
      this.caption(640, 294, PICTURES[this.level], 26).setName('coral-selection');
      this.caption(640, 338, this.pictureLabel(), 21);
      this.caption(
        640,
        403,
        'Pictures solved this visit   ' + this.practiceWins.size + ' / ' + PICTURES.length,
        22,
      );
    }
    drawEnamel(panel, 640, 504, 1000, 110, 'panel', 54);
    const title = `Picture hunt  ·  ${this.level + 1} / ${PICTURES.length}  ·  ${PICTURES[this.level]}`;
    this.caption(523, 485, title, 23, ENAMEL_INK);
    const offer = sandbox
      ? 'Practice only  ·  No rewards'
      : 'Find the hidden objects to earn ' + formatShimmers(REPEAT_PAGE_REWARD);
    this.caption(523, 525, offer, 20, '#ffe4ad').setName('coral-page-offer');
    const action = this.parked.has(this.level) ? 'Resume picture' : 'Play picture hunt';
    this.createButton(980, 504, 270, action, () => this.startHunt(), 'coral-play');
    this.createButton(640, 636, 280, this.exitLabel(), () => this.leaveActivity(), 'coral-exit');
    this.portraitCompanion?.setHeader(heading, hint);
    this.portraitCompanion?.setCards([
      {
        id: 'page',
        title,
        description: offer,
        badge: sandbox
          ? this.pictureLabel() +
            ' · ' +
            this.practiceWins.size +
            ' / ' +
            PICTURES.length +
            ' solved'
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
          ...(sandbox
            ? [
                { id: 'prev', label: '‹ Previous', onPress: () => this.changePicture(-1) },
                { id: 'next', label: 'Next ›', onPress: () => this.changePicture(1) },
              ]
            : []),
          { id: 'play', label: action, onPress: () => this.startHunt() },
          { id: 'back', label: this.exitLabel(), onPress: () => this.leaveActivity() },
        ],
      },
    ]);
  }

  private pictureLabel(): string {
    const found = this.parked.get(this.level)?.observed.size ?? 0;
    return (
      found +
      ' / ' +
      pictureGoal(this.level) +
      ' found' +
      (this.practiceWins.has(this.level) ? ' · Solved' : '')
    );
  }

  private changePicture(step: number): void {
    if (!this.isSandboxSession() || this.picture || this.finished) return;
    this.level = (this.level + step + PICTURES.length) % PICTURES.length;
    this.renderRun();
  }

  private showHint(): void {
    if (!this.picture || !this.art || this.finished) return;
    const clue = findClue(this.picture, this.observed);
    if (!clue) return;
    this.noteText?.setText(clue).setName('coral-hint-text');
    this.portraitCompanion?.setHeader('Look for this detail', clue);
  }

  private huntActions(): void {
    this.portraitCompanion?.setCards([]);
    this.portraitCompanion?.setHeader('Opening the picture…', '');
    this.portraitCompanion?.setActionGroups([
      {
        id: 'game',
        actions: [
          { id: 'hint', label: 'Hint', onPress: () => this.showHint() },
          { id: 'book', label: 'Back to notebook', onPress: () => this.openBook() },
        ],
      },
    ]);
  }

  private startHunt(): void {
    if (this.picture) return;
    this.focus = -1;
    this.art = null;
    this.phoneBoard = null;
    this.phoneList = null;
    const saved = this.parked.get(this.level);
    this.parked.delete(this.level);
    this.observed = saved?.observed ?? new Set<number>();
    // A new wrapper also invalidates late decode callbacks from a previous visit.
    const picture = saved ? { ...saved.picture } : makePicture(this.level);
    this.picture = picture;
    this.body?.destroy(true);
    this.body = this.add.container(0, 0).setDepth(10);
    this.huntActions();
    this.createButton(163, 663, 218, '← Notebook', () => this.openBook(), 'coral-book');
    const loading = this.caption(640, 328, 'Opening the picture…', 29);
    const image = new Image();
    image.src = picture.src;
    void image.decode().then(
      () => {
        if (this.picture !== picture) return;
        loading.destroy();
        this.art = image;
        this.drawHunt(picture);
      },
      () => {
        if (this.picture !== picture) return;
        loading.setText('Could not load the picture. Return to the notebook and try again.');
        this.portraitCompanion?.setHeader(
          'Picture unavailable',
          'Return to the notebook and try again.',
        );
      },
    );
  }

  private drawHunt(picture: Picture): void {
    if (!this.body) return;
    const frame = this.add.graphics();
    this.body.add(frame);
    drawEnamel(frame, 640, 319, 1236, 422, 'pearl', 36);
    drawEnamel(frame, 640, 571, 1146, 94, 'panel', 43);
    const alreadyRegistered = this.textures.exists(ART);
    if (!alreadyRegistered) {
      const art = this.art;
      if (
        !art ||
        !createPaintedCanvasTexture(this, ART, WIDTH, BOARD_HEIGHT, (ctx) =>
          paintPicture(ctx, art, picture, this.observed, this.focus),
        )
      )
        throw Error('Could not create Coral’s picture');
    }
    const scale = 1216 / WIDTH;
    this.body.add(this.add.image(32, 117, ART).setOrigin(0).setScale(scale));
    this.caption(151, 571, 'Find', 26, ENAMEL_INK);
    this.targetLine = this.caption(1129, 571, '', 27, ENAMEL_INK);
    this.createButton(1125, 663, 186, 'Hint (H)', () => this.showHint(), 'coral-hint');
    this.noteText = this.caption(647, 663, 'Tap a detail or use the arrows and Enter.', 21);
    const title = `${this.level + 1} / ${PICTURES.length}   ${PICTURES[this.level]}`;
    const levelBadge = this.add.graphics();
    this.body.add(levelBadge);
    drawEnamel(levelBadge, 640, 105, 510, 40, 'gold', 20);
    this.caption(640, 104, title, 21).setName('coral-level');
    const field = this.add
      .zone(32, 117, 1216, HEIGHT * scale)
      .setOrigin(0)
      .setInteractive({ useHandCursor: true });
    field.on('pointerdown', () => this.inspect(-1));
    this.body.add(field);
    let zoom: HTMLDivElement | undefined;
    if (this.portraitCompanion) {
      const strip = document.createElement('div');
      strip.style.cssText =
        'overflow-x:auto;border-radius:18px;max-width:100%;touch-action:pan-x pan-y';
      zoom = document.createElement('div');
      zoom.style.cssText = 'position:relative;width:1075px;height:357px';
      strip.append(zoom);
      this.phoneList = document.createElement('canvas');
      this.phoneList.style.cssText =
        'display:block;width:100%;background:#48305e;border-radius:22px';
      this.phoneList.width = picture.targets.length * 134;
      this.phoneList.height = BOARD_HEIGHT - HEIGHT;
      this.phoneBoard = document.createElement('canvas');
      this.phoneBoard.width = WIDTH;
      this.phoneBoard.height = HEIGHT;
      this.phoneBoard.style.cssText =
        'width:100%;height:100%;max-width:none;margin:0;display:block;pointer-events:none';
      zoom.append(this.phoneBoard);
      this.portraitCompanion.appendCardContent(this.phoneList);
      this.portraitCompanion.appendCardContent(strip);
    }
    // Install decoys first so the correct find takes precedence near a shared edge.
    picture.items.forEach((_, offset) => {
      const index = picture.items.length - 1 - offset;
      const { x, y, size, label } = picture.items[index];
      const hit = hitSize(size);
      const name =
        index < picture.targets.length
          ? 'wp14-beachcombing-spot:' + (index + 1)
          : 'coral-cell:' + index;
      const zone = this.add
        .zone(32 + x * scale, 117 + y * scale, hit * scale, hit * scale)
        .setInteractive({ useHandCursor: true })
        .setName(name);
      zone.on('pointerdown', () => this.inspect(index));
      this.body?.add(zone);
      if (zoom) {
        const button = document.createElement('button');
        button.style.cssText = `position:absolute;background:transparent;border:0;width:${hit * 0.7}px;height:${hit * 0.7}px;left:${(x - hit / 2) * 0.7}px;top:${(y - hit / 2) * 0.7}px`;
        button.setAttribute('aria-label', label);
        button.onclick = () => this.inspect(index);
        zoom.append(button);
      }
    });
    this.repaint(alreadyRegistered);
  }

  private openBook(): void {
    if (!this.picture || this.finished) return;
    this.parked.set(this.level, { picture: this.picture, observed: this.observed });
    this.art = null;
    this.phoneBoard = null;
    this.phoneList = null;
    this.picture = null;
    this.renderRun();
  }

  private repaint(redrawTexture = true): void {
    if (!this.picture || !this.art) return;
    const texture = this.textures.get(ART) as Phaser.Textures.CanvasTexture;
    if (redrawTexture) {
      paintPicture(texture.context, this.art, this.picture, this.observed, this.focus);
      texture.refresh();
    }
    const count = `${this.observed.size}/${this.picture.targets.length}`;
    this.targetLine?.setText(count).setName('coral-targets');
    if (this.phoneBoard && this.phoneList) {
      this.phoneBoard.getContext('2d')?.drawImage(texture.canvas, 0, 0);
      this.phoneList
        .getContext('2d')
        ?.drawImage(texture.canvas, (this.phoneList.width - WIDTH) / 2, -HEIGHT);
      this.phoneList.setAttribute(
        'aria-label',
        this.picture.targets
          .filter((_, index) => !this.observed.has(index))
          .map((item) => item.label)
          .join(', '),
      );
      this.portraitCompanion?.setHeader(
        'Find the details   ' + count,
        'Swipe across the picture and tap each find.',
      );
    }
  }

  private inspect(index: number): void {
    const picture = this.picture;
    if (!picture || this.finished || !this.art) return;
    if (index >= picture.targets.length) index = -1;
    if (index < 0 || this.observed.has(index)) {
      this.noteText?.setText(
        index < 0 ? 'Keep looking! Match the pictures on the list.' : 'You already found that one!',
      );
      return;
    }
    this.observed.add(index);
    if (this.observed.size < picture.targets.length) {
      playActivitySfx('puzzle-step');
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
    if (this.isSandboxSession()) this.practiceWins.add(this.level);
    playActivitySfx('activity-success');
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
    const headline =
      finale && (!sandbox || this.practiceWins.size === PICTURES.length)
        ? 'All ten pictures complete!'
        : `Level ${this.level + 1} complete!`;
    const next = finale ? 'Back to picture 1' : 'Next picture';
    const panel = this.add.graphics();
    this.body?.add(panel);
    drawEnamel(panel, 640, 358, 856, 462, 'pearl', 86);
    drawEnamel(panel, 640, 194, 124, 124, 'gold', 62);
    this.caption(640, 194, '✦', 74);
    for (const x of [502, 778]) this.caption(x, 200, '✦', 46, '#995aac');
    this.caption(640, 292, headline, 34).setName('wp14-beachcombing-result');
    const summaryText = sandbox
      ? 'Pictures solved this visit   ' +
        this.practiceWins.size +
        ' / ' +
        PICTURES.length +
        '   ·   Adventure stays unchanged.'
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
    if (sandbox)
      this.createButton(
        640,
        520,
        220,
        'Choose picture',
        () => this.returnToSelection(),
        'coral-choose',
      );
    this.createButton(
      sandbox ? 390 : 500,
      520,
      260,
      next,
      () => this.restartRun(),
      'coral-next-page',
    );
    this.createButton(sandbox ? 890 : 780, 520, 260, this.resultExitLabel(), () =>
      this.leaveActivity(),
    );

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
          ...(sandbox
            ? [{ id: 'choose', label: 'Choose picture', onPress: () => this.returnToSelection() }]
            : []),
          { id: 'again', label: next, onPress: () => this.restartRun() },
          { id: 'back', label: this.resultExitLabel(), onPress: () => this.leaveActivity() },
        ],
      },
    ]);
  }

  private returnToSelection(): void {
    if (!this.finished || !this.isSandboxSession()) return;
    this.picture = null;
    this.finished = false;
    this.observed.clear();
    this.renderRun();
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
