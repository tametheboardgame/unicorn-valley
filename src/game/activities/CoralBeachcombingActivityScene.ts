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
import { PortraitModalCompanion } from '../ui/PortraitModalCompanion';
import { UI_COLOURS, UI_FONT, applyButtonHover } from '../ui/uiTheme';
import {
  FIRST_PAGE_REWARD,
  REPEAT_PAGE_REWARD,
  getNextBeachcombingTrail,
  getNextSandboxBeachcombingTrail,
  recordCoralBeachcombingTrail,
} from './CoralBeachcombingActivity';

interface CoralBeachcombingSceneData {
  returnScene?: string;
}

interface ObservationSpot {
  icon: string;
  label: string;
  note: string;
}

const OBSERVATIONS: Readonly<Record<BeachcombingTrail, readonly ObservationSpot[]>> = {
  'crab-tracks': [
    { icon: '🦀', label: 'Tiny tracks', note: 'Tiny footprints zig-zag across the damp sand.' },
    { icon: '🌊', label: 'Wave edge', note: 'A small wave smooths half the trail away.' },
    { icon: '🪨', label: 'Pebble shade', note: 'The tracks pause beside a cool pebble shadow.' },
    {
      icon: '👀',
      label: 'Quiet watch',
      note: 'You spot the little crab from far enough away not to bother it.',
    },
    { icon: '✏️', label: 'Sketch it', note: 'You copy the track shape into Coral’s notebook.' },
  ],
  'tidepool-star': [
    {
      icon: '💧',
      label: 'Clear pool',
      note: 'The tide pool is clear enough to see patterns below.',
    },
    { icon: '⭐', label: 'Star shape', note: 'A star-shaped pattern appears between the stones.' },
    { icon: '🌿', label: 'Sea ribbon', note: 'A ribbon of seaweed waves gently under the water.' },
    {
      icon: '🐚',
      label: 'Shell edge',
      note: 'An empty shell catches a bright reflection at the pool edge.',
    },
    {
      icon: '✏️',
      label: 'Sketch it',
      note: 'You draw the pool without touching anything living inside.',
    },
  ],
  'moon-shell': [
    { icon: '🌙', label: 'Moon gleam', note: 'Moonlit Point makes the damp sand look silver.' },
    {
      icon: '🐚',
      label: 'Pearly shapes',
      note: 'A few empty shells make a crescent pattern near the tideline.',
    },
    { icon: '✨', label: 'Shell shine', note: 'One shell flashes when the water slides back.' },
    {
      icon: '🌊',
      label: 'Tide line',
      note: 'The next wave moves the pattern without anyone needing to collect it.',
    },
    {
      icon: '✏️',
      label: 'Sketch it',
      note: 'You record the shapes and leave the beach exactly as you found it.',
    },
  ],
};

const REQUIRED_OBSERVATIONS = 4;

export class CoralBeachcombingActivityScene extends Phaser.Scene {
  private miniGameSession: MiniGameSession | null = null;
  private returnScene = 'StarlightBeachScene';
  private trail: BeachcombingTrail = 'crab-tracks';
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

    this.input.keyboard?.on('keydown-ESC', this.leaveActivity, this);
    const chooseSpot = (event: KeyboardEvent) => {
      if (!event.repeat && /^[1-5]$/.test(event.key)) this.observe(Number(event.key) - 1);
    };
    this.input.keyboard?.on('keydown', chooseSpot);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off('keydown-ESC', this.leaveActivity, this);
      this.input.keyboard?.off('keydown', chooseSpot);
      this.portraitCompanion?.destroy();
      this.portraitCompanion = null;
      this.body?.destroy(true);
      this.body = null;
      this.noteText = null;
    });
  }

  private createBackdrop(): void {
    const paper = this.add.graphics().setName('wp14-beachcombing-panel');
    paper.fillStyle(0x447d94).fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    for (let y = 0; y < 800; y += 68) {
      for (let x = -60; x < 1400; x += 120)
        paper.fillStyle(0x94dcd5, 0.16).fillEllipse(x + (y % 136 ? 60 : 0), y, 130, 45);
    }
    paper.fillStyle(0x302949, 0.32).fillRoundedRect(79, 43, 1128, 646, 32);
    paper.fillStyle(0x9edbd6).fillRoundedRect(76, 31, 1128, 646, 32);
    paper.fillStyle(0xfffaed).fillRoundedRect(86, 36, 1108, 627, 26);
    for (let i = 0; i < 14; i++) {
      const x = 146 + i * 76;
      paper.fillStyle(0x947264).fillCircle(x, 48, 9);
      paper.fillStyle(0xf6bc7e).fillRoundedRect(x - 5, 16, 10, 35, 5);
      paper.fillStyle(0xffebba).fillRoundedRect(x - 3, 17, 4, 30, 2);
    }
    for (let y = 468; y <= 588; y += 40)
      paper.lineStyle(2, 0x94c8d6, 0.35).lineBetween(140, y, 1140, y);
    this.add
      .text(GAME_WIDTH / 2, 87, '🔎 Coral’s Beachcombing Notebook', {
        color: UI_COLOURS.ink,
        fontFamily: UI_FONT,
        fontSize: '34px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.add
      .text(
        GAME_WIDTH / 2,
        124,
        'Spot four different clues. Take your time and leave every creature where it belongs.',
        {
          color: UI_COLOURS.softInk,
          fontFamily: UI_FONT,
          fontSize: '16px',
          fontStyle: 'bold',
          align: 'center',
          wordWrap: { width: 900 },
        },
      )
      .setOrigin(0.5);
  }

  private renderRun(): void {
    this.body?.destroy(true);
    this.body = this.add.container(0, 0).setDepth(10);

    if (this.finished) {
      this.renderResult();
      return;
    }

    const outcome = BEACHCOMBING_OUTCOMES.find(({ trail }) => trail === this.trail);
    const heading = this.add
      .text(
        GAME_WIDTH / 2,
        165,
        `${outcome?.icon ?? '🔎'} ${outcome?.name ?? 'Follow today’s little clue'}`,
        {
          color: UI_COLOURS.ink,
          fontFamily: UI_FONT,
          fontSize: '24px',
          fontStyle: 'bold',
        },
      )
      .setOrigin(0.5)
      .setName(`wp14-beachcombing-trail:${this.trail}`);
    this.body.add(heading);

    if (!this.isSandboxSession()) {
      this.body.add(
        this.add
          .text(
            640,
            207,
            'Free to play  ·  Finish a page to earn ' + formatShimmers(REPEAT_PAGE_REWARD),
            {
              fontFamily: UI_FONT,
              fontSize: '20px',
              fontStyle: 'bold',
              color: '#175c54',
              backgroundColor: '#e1f7e8',
              padding: { x: 18, y: 7 },
            },
          )
          .setOrigin(0.5)
          .setName('coral-page-offer'),
      );
    }
    this.createButton(
      245,
      GAME_HEIGHT - 106,
      238,
      this.exitLabel(),
      () => this.leaveActivity(),
      this.body,
    );
    const spots = OBSERVATIONS[this.trail];
    spots.forEach((spot, index) => {
      const x = 220 + index * 210;
      const selected = this.observed.has(index);
      const frame = this.add.graphics();
      frame.fillStyle(0x554257, 0.14).fillRoundedRect(x - 90, 250, 186, 182, 22);
      frame
        .fillStyle(selected ? 0xdcf6da : 0xffffff)
        .lineStyle(4, selected ? 0x539875 : 0x83bcc7)
        .fillRoundedRect(x - 93, 244, 186, 182, 22)
        .strokeRoundedRect(x - 93, 244, 186, 182, 22);
      frame.fillStyle(selected ? 0xb5e6b8 : 0xffebcd).fillCircle(x, 310, 44);
      this.body?.add(frame);
      const card = this.add
        .rectangle(x, 335, 186, 182, 0xffffff, 0.001)
        .setInteractive({ useHandCursor: true })
        .setName(`wp14-beachcombing-spot:${index + 1}`);
      const icon = this.add
        .text(x, 310, spot.icon, { fontFamily: UI_FONT, fontSize: '44px' })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });
      const label = this.add
        .text(x, 385, `${index + 1}. ${spot.label}${selected ? ' ✓' : ''}`, {
          color: UI_COLOURS.ink,
          fontFamily: UI_FONT,
          fontSize: '17px',
          fontStyle: 'bold',
          align: 'center',
          wordWrap: { width: 155 },
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

      const inspect = () => this.observe(index);
      card.on('pointerdown', inspect);
      icon.on('pointerdown', inspect);
      label.on('pointerdown', inspect);
      this.body?.add([card, icon, label]);
    });

    const progress = this.add.graphics();
    for (let i = 0; i < REQUIRED_OBSERVATIONS; i++) {
      const x = 544 + i * 64;
      progress
        .fillStyle(i < this.observed.size ? 0x4b9c87 : 0xd8e8e5)
        .fillRoundedRect(x - 27, 449, 54, 10, 5);
    }
    this.body.add(progress);
    this.noteText = this.add
      .text(
        GAME_WIDTH / 2,
        505,
        `${this.observed.size}/${REQUIRED_OBSERVATIONS} observations recorded. Pick any four.`,
        {
          color: '#4e6571',
          fontFamily: UI_FONT,
          fontSize: '20px',
          fontStyle: 'bold',
          align: 'center',
          backgroundColor: '#ffffffd8',
          padding: { x: 16, y: 10 },
          wordWrap: { width: 820 },
        },
      )
      .setOrigin(0.5);
    this.body.add(this.noteText);
    this.refreshPortraitCompanion();
  }

  private refreshPortraitCompanion(note?: ObservationSpot): void {
    if (!this.portraitCompanion || this.finished) {
      return;
    }

    const outcome = BEACHCOMBING_OUTCOMES.find(({ trail }) => trail === this.trail);
    const progressLine = `${this.observed.size}/${REQUIRED_OBSERVATIONS} observations recorded. Pick any four.`;
    this.portraitCompanion.setHeader(
      `${outcome?.icon ?? '🔎'} Coral’s Beachcombing Notebook`,
      this.isSandboxSession()
        ? 'Practise spotting four things. Your adventure Bag stays unchanged.'
        : 'Spot four different things to earn ' +
            formatShimmers(REPEAT_PAGE_REWARD) +
            '. No timer, no entry fee.',
    );
    this.portraitCompanion.setCards([
      {
        id: 'progress',
        title: note ? `${note.icon} ${note.label}` : 'Today’s little clue',
        description: note?.note ?? progressLine,
        badge: note ? progressLine : undefined,
      },
    ]);
    this.portraitCompanion.setActionGroups([
      {
        id: 'observations',
        label: 'Choose things to notice',
        actions: OBSERVATIONS[this.trail].map((spot, index) => ({
          id: `spot-${index + 1}`,
          label: `${spot.icon} ${spot.label}${this.observed.has(index) ? ' ✓' : ''}`,
          selected: this.observed.has(index),
          onPress: () => this.observe(index),
        })),
      },
      {
        id: 'exit',
        actions: [{ id: 'back', label: this.exitLabel(), onPress: () => this.leaveActivity() }],
      },
    ]);
  }

  private observe(index: number): void {
    if (this.finished) {
      return;
    }
    const spot = OBSERVATIONS[this.trail][index];
    if (!spot || this.observed.has(index)) {
      return;
    }
    this.observed.add(index);
    if (this.observed.size >= REQUIRED_OBSERVATIONS) {
      this.finished = true;
      try {
        runMiniGameAdventureEffect(this.miniGameSession, 'collection', () => {
          this.receipt = recordCoralBeachcombingTrail(getBrowserSaveService(), this.trail);
        });
      } catch {
        this.finished = false;
        this.observed.delete(index);
        const retry = 'Could not save this page. Tap the last clue to try again.';
        this.noteText?.setText(retry);
        this.refreshPortraitCompanion({ ...spot, note: retry });
        return;
      }
      this.cameras.main.flash(110, 195, 237, 231, false);
      this.renderRun();
      return;
    }
    this.renderRun();
    this.noteText?.setText(
      `${spot.icon} ${spot.note}\n${this.observed.size}/${REQUIRED_OBSERVATIONS} observations recorded.`,
    );
    this.refreshPortraitCompanion(spot);
  }

  private renderResult(): void {
    const sandbox = this.isSandboxSession();
    const progress = this.receipt;
    const reward = progress?.firstCompletion
      ? 'First page bonus  +' + formatShimmers(FIRST_PAGE_REWARD)
      : 'Page complete  +' + formatShimmers(REPEAT_PAGE_REWARD);
    const outcome = BEACHCOMBING_OUTCOMES.find(({ trail }) => trail === this.trail);
    if (!outcome) {
      return;
    }
    const title = this.add
      .text(GAME_WIDTH / 2, 190, `${outcome.icon} ${outcome.name}`, {
        color: UI_COLOURS.ink,
        fontFamily: UI_FONT,
        fontSize: '30px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setName('wp14-beachcombing-result');
    const summaryText = sandbox
      ? 'Practice note complete. Nothing living was taken, and your adventure notebook stays unchanged.'
      : progress?.newOutcome
        ? 'Coral adds a new trail to your notebook.'
        : 'Coral adds your latest observations to this trail.';
    const summary = this.add
      .text(
        GAME_WIDTH / 2,
        285,
        `${summaryText}${sandbox ? '' : `\n\nNotebook: ${progress?.completedOutcomeCount ?? 0}/${progress?.totalOutcomeCount ?? 0} pages discovered.`}`,
        {
          color: UI_COLOURS.softInk,
          fontFamily: UI_FONT,
          fontSize: '18px',
          fontStyle: 'bold',
          align: 'center',
          wordWrap: { width: 780 },
          backgroundColor: '#ffffffd8',
          padding: { x: 20, y: 14 },
        },
      )
      .setOrigin(0.5);
    this.body?.add([title, summary]);
    if (progress)
      this.body?.add(
        this.add
          .text(640, 380, reward, {
            fontFamily: UI_FONT,
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#175c54',
            backgroundColor: '#e1f7e8',
            padding: { x: 22, y: 12 },
          })
          .setOrigin(0.5)
          .setName('coral-page-receipt'),
      );
    this.createButton(
      500,
      520,
      260,
      '🔎 Beachcomb again',
      () => this.restartRun(),
      this.body,
      'coral-next-page',
    );
    this.createButton(780, 520, 260, this.resultExitLabel(), () => this.leaveActivity(), this.body);

    this.portraitCompanion?.setHeader(
      `${outcome.icon} ${outcome.name}`,
      sandbox ? 'Practice note complete.' : reward,
    );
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
          { id: 'again', label: '🔎 Beachcomb again', onPress: () => this.restartRun() },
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
    this.renderRun();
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
    parent: Phaser.GameObjects.Container | null = null,
    name?: string,
  ): void {
    const button = this.add
      .rectangle(x, y, width, 58, UI_COLOURS.mint, 1)
      .setStrokeStyle(3, 0x6aa996, 1)
      .setInteractive({ useHandCursor: true });
    const label = this.add
      .text(x, y, labelText, {
        color: UI_COLOURS.ink,
        fontFamily: UI_FONT,
        fontSize: '16px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    if (name) button.setName(name);
    applyButtonHover(button, UI_COLOURS.mint, UI_COLOURS.blush);
    button.on('pointerdown', onPress);
    label.on('pointerdown', onPress);
    parent?.add([button, label]);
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
