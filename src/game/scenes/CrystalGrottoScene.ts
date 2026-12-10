import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { launchMiniGame } from '../minigames/MiniGameLauncher';
import { getBrowserQuestEngine } from '../quests/browserQuestEngine';
import { getBrowserSaveService } from '../save/browserSaveService';
import { CrystalGrottoStoryService, type CrystalNoteId } from '../story/CrystalGrottoStoryService';
import { getValleyLightsEggClue } from '../story/PipEggArc';
import { crystalShard } from '../world/CrystalBrookDistrictPresentation';
import {
  CRYSTAL_BROOK_GROTTO_THRESHOLD,
  setCrystalBrookPlayerSpawn,
} from '../world/CrystalBrookMap';
import { CRYSTAL_GROTTO_MAP } from '../world/MicroLocationTraversalMaps';
import { InteractiveMicroLocationScene } from './InteractiveMicroLocationScene';

const PLAYER_TEXTURE_KEY = 'player-unicorn-crystal-grotto';
const BROOK_RETURN = CRYSTAL_BROOK_GROTTO_THRESHOLD.returnPosition;
const CRYSTALARIUM_ALTAR = { x: 1090, y: 190 } as const;
const NOTE_INTERACTIONS = [
  {
    id: 'interaction:grotto-note-low',
    note: 'low',
    label: 'Broad blue crystal',
    actionLabel: 'Tap gently',
    position: { x: 315, y: 365 },
    interactionRadius: 145,
  },
  {
    id: 'interaction:grotto-note-bright',
    note: 'bright',
    label: 'Slim aqua crystal',
    actionLabel: 'Tap gently',
    position: { x: 650, y: 245 },
    interactionRadius: 145,
  },
  {
    id: 'interaction:grotto-note-bell',
    note: 'bell',
    label: 'Little lavender crystal',
    actionLabel: 'Tap gently',
    position: { x: 955, y: 390 },
    interactionRadius: 145,
  },
] as const;

export class CrystalGrottoScene extends InteractiveMicroLocationScene {
  private story: CrystalGrottoStoryService | null = null;
  private completedGlow: Phaser.GameObjects.Graphics | null = null;

  public constructor() {
    super('CrystalGrottoScene');
  }

  public create(): void {
    const saveService = getBrowserSaveService();
    this.story = new CrystalGrottoStoryService(saveService, getBrowserQuestEngine());
    this.createEnvironment(this.story.isGrottoGlowing());
    this.initialiseMicroLocation({
      playerTextureKey: PLAYER_TEXTURE_KEY,
      worldBounds: { x: 70, y: 115, width: GAME_WIDTH - 140, height: GAME_HEIGHT - 185 },
      playerSpawn: CRYSTAL_GROTTO_MAP.playerSpawn,
      colliders: CRYSTAL_GROTTO_MAP.colliders,
      feedback: { y: 112, color: '#4b4668', backgroundColor: '#f4fbfff0' },
    });
  }

  protected getMicroLocationInteractions(): readonly InteractionTarget[] {
    return [
      {
        id: 'interaction:grotto-crystalarium-altar',
        label: 'Crystalarium Altar',
        actionLabel: 'Play Crystalarium',
        position: CRYSTALARIUM_ALTAR,
        interactionRadius: 110,
        priority: 35,
        result: { type: 'message', title: 'Crystalarium', message: '' },
      },
      {
        id: 'interaction:grotto-exit',
        label: 'Crystal Brook',
        actionLabel: 'Go outside',
        position: { x: GAME_WIDTH / 2, y: GAME_HEIGHT - 88 },
        interactionRadius: 135,
        priority: 30,
        result: { type: 'message', title: 'Exit', message: '' },
      },
      ...NOTE_INTERACTIONS.map(
        (note): InteractionTarget => ({
          id: note.id,
          label: note.label,
          actionLabel: note.actionLabel,
          position: note.position,
          interactionRadius: note.interactionRadius,
          priority: 20,
          result: { type: 'message', title: note.label, message: '' },
        }),
      ),
      {
        id: 'interaction:grotto-pool',
        label: 'Singing pool',
        actionLabel: 'Listen',
        position: { x: 640, y: 440 },
        interactionRadius: 145,
        result: { type: 'message', title: 'Singing Pool', message: '' },
      },
    ];
  }

  protected activateMicroLocationInteraction(id: string): void {
    if (id === 'interaction:grotto-crystalarium-altar') {
      void launchMiniGame(this, {
        gameId: 'crystalarium',
        variantId: 'resonance-patterns',
        source: 'world',
        worldContext: {
          locationId: 'crystal-grotto',
          interactionId: 'crystalarium-altar',
        },
      }).catch(() => {
        this.showMicroLocationFeedback('The altar is resting. Please try again.');
      });
      return;
    }
    if (id === 'interaction:grotto-exit') {
      this.leaveMicroLocation();
      return;
    }
    if (id === 'interaction:grotto-pool') {
      const clue = this.story?.isGrottoGlowing()
        ? getValleyLightsEggClue(getBrowserSaveService().load())
        : null;
      this.showMicroLocationFeedback(
        clue ??
          (this.story?.isStoryComplete()
            ? 'The pool carries all three crystal notes now. Ripples spread them around the cave in a soft repeating tune. 🎵'
            : 'Water drips into the pool in a steady rhythm. The surrounding crystals seem ready to answer it.'),
      );
      return;
    }
    const note = NOTE_INTERACTIONS.find((candidate) => candidate.id === id);
    if (note) {
      this.playNote(note.note, note.position);
    }
  }

  protected leaveMicroLocation(): void {
    setCrystalBrookPlayerSpawn(BROOK_RETURN);
    this.scene.start('CrystalBrookScene');
  }

  protected onMicroLocationShutdown(): void {
    this.story = null;
    this.completedGlow = null;
  }

  private playNote(note: CrystalNoteId, position: { x: number; y: number }): void {
    const messages: Record<CrystalNoteId, string> = {
      low: 'Hummm. The broad blue crystal makes a low note you can almost feel through the floor. 💎',
      bright: 'Ping! The aqua crystal answers with a clear bright note above the pool. ✨',
      bell: 'Ting! The little lavender crystal finishes the pattern. All three notes echo back together. 🔔🎵',
    };
    if (this.story?.playCrystalNote(note)) {
      const clue =
        note === 'bell' && this.story.isGrottoGlowing()
          ? getValleyLightsEggClue(getBrowserSaveService().load())
          : null;
      this.showMicroLocationFeedback(clue ?? messages[note]);
      this.playCrystalBurst(position, note === 'bell');
      this.completedGlow?.setVisible(this.story.isGrottoGlowing());
      return;
    }
    this.showMicroLocationFeedback(
      this.story?.isStoryComplete()
        ? `${messages[note]} The grotto already knows where this note belongs.`
        : 'That crystal makes a lovely sound, but Echo’s pattern is waiting for a different note first.',
    );
  }

  private playCrystalBurst(position: { x: number; y: number }, grand: boolean): void {
    for (let index = 0; index < (grand ? 10 : 6); index += 1) {
      const sparkle = this.add
        .text(position.x, position.y, index % 2 === 0 ? '✦' : '·', {
          color: grand ? '#fff1a8' : '#c9f7ff',
          fontFamily: 'system-ui, sans-serif',
          fontSize: grand ? '24px' : '18px',
          fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setDepth(30);
      const count = grand ? 10 : 6;
      const angle = (Math.PI * 2 * index) / count;
      this.tweens.add({
        targets: sparkle,
        x: position.x + Math.cos(angle) * (grand ? 115 : 75),
        y: position.y + Math.sin(angle) * (grand ? 80 : 55),
        alpha: 0,
        duration: grand ? 950 : 650,
        onComplete: () => sparkle.destroy(),
      });
    }
    this.cameras.main.flash(grand ? 180 : 90, 205, 245, 255, false);
  }

  private drawCavernWalls(): void {
    const walls = this.add.graphics().setName('crystal-grotto:cavern-walls');
    const mirroredX = (x: number, right: boolean) => (right ? GAME_WIDTH - x : x);
    for (const right of [false, true]) {
      const strata = [
        { edge: 176, crest: 138, colour: 0x27364d },
        { edge: 119, crest: 88, colour: 0x304058 },
        { edge: 68, crest: 46, colour: 0x465772 },
      ];
      for (const { edge, crest, colour } of strata) {
        walls.fillStyle(colour);
        walls.fillPoints(
          [
            [0, 45],
            [edge + 57, 45],
            [edge, 143],
            [crest, 243],
            [edge + 12, 326],
            [crest - 18, 435],
            [edge - 26, 542],
            [crest - 11, 673],
            [0, GAME_HEIGHT],
          ].map(([x, y]) => new Phaser.Math.Vector2(mirroredX(x, right), y)),
          true,
        );
      }
    }
    walls.fillStyle(0x253950).fillRect(0, 0, GAME_WIDTH, 98);
    walls.lineStyle(3, 0x7d8fa6, 0.4).lineBetween(245, 113, GAME_WIDTH - 245, 113);
    for (const [x, y, width] of [
      [215, 417, 32],
      [180, 532, 22],
      [301, 568, 26],
      [949, 540, 29],
      [1062, 468, 35],
      [1094, 577, 25],
    ]) {
      walls.fillStyle(0x576d86, 0.65).fillEllipse(x, y, width, 8);
      walls.fillStyle(0xa2afba, 0.34).fillEllipse(x + 4, y - 3, width * 0.65, 3);
    }
  }

  private createEnvironment(glowing: boolean): void {
    this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x334b69)
      .setName('crystal-grotto:room');
    this.drawCavernWalls();
    this.add
      .ellipse(640, 470, 760, 250, 0x354b58)
      .setStrokeStyle(7, 0x687a96, 0.67)
      .setName('crystal-grotto:pool');
    this.add.ellipse(640, 470, 710, 206, 0x1a617a).setStrokeStyle(5, 0x74cfd2, 0.68);
    this.add.ellipse(640, 465, 620, 165, 0x2c95a9, 0.78);
    this.add.ellipse(650, 442, 460, 96, 0x8bd9dd, 0.24);
    const reflections = this.add.graphics().setName('crystal-grotto:pool-reflections');
    for (const [x, y, width] of [
      [406, 470, 54],
      [502, 431, 94],
      [677, 456, 146],
      [739, 502, 108],
      [810, 450, 80],
      [518, 498, 64],
    ]) {
      reflections.fillStyle(0xbfebeb, 0.36).fillEllipse(x, y, width, 4);
      reflections.fillStyle(0x88c9ec, 0.27).fillEllipse(x + 19, y + 10, width * 0.7, 3);
    }

    const crystals = [
      { width: 78, height: 190, colour: 0x78bfe2, shadow: 0x3d7598, name: 'low-crystal' },
      { width: 55, height: 139, colour: 0x82e0d7, shadow: 0x39918e, name: 'bright-crystal' },
      { width: 48, height: 122, colour: 0xb7a0e8, shadow: 0x6a5296, name: 'bell-crystal' },
    ] as const;
    NOTE_INTERACTIONS.forEach(({ position: { x, y } }, index) => {
      const crystal = crystals[index];
      const art = this.add.graphics().setPosition(x, y).setName(`crystal-grotto:${crystal.name}`);
      const palette = {
        face: crystal.colour,
        light: 0xe8faff,
        shadow: crystal.shadow,
        glimmer: crystal.colour,
      };
      art.fillStyle(0x172837, 0.75).fillEllipse(0, 4, crystal.width + 48, 26);
      crystalShard(
        art,
        -crystal.width * 0.47,
        1,
        crystal.width * 0.48,
        crystal.height * 0.43,
        -15,
        palette,
      );
      crystalShard(
        art,
        crystal.width * 0.49,
        5,
        crystal.width * 0.42,
        crystal.height * 0.34,
        11,
        palette,
      );
      crystalShard(art, 0, 0, crystal.width, crystal.height, 5, palette);
    });
    // Distinct repeat-play destination, not part of the one-time doorway melody.
    // Keep the final Grotto environment redesign independent from H6.9C6.
    const altar = this.add.container(CRYSTALARIUM_ALTAR.x, CRYSTALARIUM_ALTAR.y).setDepth(18);
    altar.setName('crystal-grotto:crystalarium-altar');
    altar.add([
      this.add.ellipse(0, 40, 158, 35, 0x071d36, 0.65),
      this.add.ellipse(0, 22, 144, 63, 0x496e86).setStrokeStyle(4, 0x9ae2f0),
      this.add.ellipse(0, 8, 122, 42, 0x184a76).setStrokeStyle(3, 0xcaf6ff),
      this.add.triangle(-34, -3, 0, 44, 18, 0, 36, 44, 0x63cddd),
      this.add.triangle(3, -16, 0, 60, 20, 0, 40, 60, 0xbd91e7),
      this.add.triangle(35, -3, 0, 46, 18, 0, 36, 46, 0x82bfff),
      this.add
        .text(0, 63, '✦ PLAY CRYSTALARIUM ✦', {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '16px',
          fontStyle: 'bold',
          color: '#fff7d4',
          backgroundColor: '#223e5cdd',
          padding: { x: 8, y: 5 },
        })
        .setOrigin(0.5),
    ]);
    this.tweens.add({
      targets: altar,
      y: CRYSTALARIUM_ALTAR.y - 5,
      yoyo: true,
      repeat: -1,
      duration: 1350,
      ease: 'Sine.InOut',
    });
    this.completedGlow = this.add.graphics().setName('crystal-grotto:completed-glow');
    for (const note of NOTE_INTERACTIONS) {
      this.completedGlow
        .fillStyle(0xffe9a7, 0.29)
        .fillEllipse(note.position.x, note.position.y + 6, 125, 26)
        .lineStyle(2, 0xffebc2, 0.75)
        .strokeEllipse(note.position.x, note.position.y + 6, 125, 26);
    }
    this.completedGlow.setVisible(glowing);
    this.add
      .ellipse(GAME_WIDTH / 2, GAME_HEIGHT - 76, 250, 88, 0x58705f, 0.95)
      .setStrokeStyle(5, 0xcaf1dc, 0.78)
      .setName('crystal-grotto:exit');
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 76, '🌿 Crystal Brook', {
        color: '#f4fff7',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.add
      .text(GAME_WIDTH / 2, 54, '💎 Crystal Grotto', {
        color: '#f2fbff',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '30px',
        fontStyle: 'bold',
        backgroundColor: '#263a55dc',
        padding: { x: 16, y: 7 },
      })
      .setOrigin(0.5);
    this.add
      .text(GAME_WIDTH / 2, 91, 'Three crystals, three notes, one very echoey pool', {
        color: '#d8edf1',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '15px',
      })
      .setOrigin(0.5);
  }
}
