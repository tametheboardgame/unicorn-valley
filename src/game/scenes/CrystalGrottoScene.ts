import type Phaser from 'phaser';
import { withCrystalNoteRewardAudio } from '../audio/SemanticSfx';
import { getWorldConversationPresenter } from '../dialogue/WorldConversationPresenter';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { launchMiniGame } from '../minigames/MiniGameLauncher';
import { R6_SUPPORTING_RESIDENTS } from '../population/R6SupportingResidentContent';
import {
  createSupportingResidentSprite,
  resolveSupportingResidentDisplaySize,
} from '../population/SupportingResidentArt';
import { getBrowserQuestEngine } from '../quests/browserQuestEngine';
import { getBrowserSaveService } from '../save/browserSaveService';
import { CrystalGrottoStoryService, type CrystalNoteId } from '../story/CrystalGrottoStoryService';
import { HORNSMITH_DOOR_FLAG } from '../story/CrystalSongProgress';
import { getValleyLightsEggClue } from '../story/PipEggArc';
import { followUnicornNameTag } from '../ui/CharacterNameTag';
import { createNotificationLabel } from '../ui/NotificationTheme';
import { crystalShard } from '../world/CrystalBrookDistrictPresentation';
import {
  CRYSTAL_BROOK_GROTTO_THRESHOLD,
  setCrystalBrookPlayerSpawn,
} from '../world/CrystalBrookMap';
import {
  drawCrystalariumTable,
  drawCrystalGrottoChamber,
  drawResonancePlinth,
  drawWorkshopDoor,
} from '../world/CrystalGrottoArt';
import {
  CRYSTAL_GROTTO_MAP,
  CRYSTALARIUM_TABLE,
  CRYSTALARIUM_TABLE_APPROACH,
  GROTTO_ECHO,
  GROTTO_EXIT,
  GROTTO_NOTES,
  GROTTO_POOL,
  GROTTO_WORKSHOP,
} from '../world/MicroLocationTraversalMaps';
import { drawHornsmith, HORNSMITH_SPEAKER, preloadHornsmith } from '../world/UnicornServiceArt';
import { InteractiveMicroLocationScene } from './InteractiveMicroLocationScene';

const PLAYER_TEXTURE_KEY = 'player-unicorn-crystal-grotto';
const BROOK_RETURN = CRYSTAL_BROOK_GROTTO_THRESHOLD.returnPosition;
const NOTE_INTERACTIONS = [
  {
    id: 'interaction:grotto-note-low',
    note: 'low',
    label: '1 · Broad blue crystal',
    actionLabel: 'Tap gently',
    ...GROTTO_NOTES.low,
    interactionRadius: 150,
  },
  {
    id: 'interaction:grotto-note-bright',
    note: 'bright',
    label: '2 · Tall aqua crystal',
    actionLabel: 'Tap gently',
    ...GROTTO_NOTES.bright,
    interactionRadius: 150,
  },
  {
    id: 'interaction:grotto-note-bell',
    note: 'bell',
    label: '3 · Little lavender crystal',
    actionLabel: 'Tap gently',
    ...GROTTO_NOTES.bell,
    interactionRadius: 150,
  },
] as const;

export class CrystalGrottoScene extends InteractiveMicroLocationScene {
  private story: CrystalGrottoStoryService | null = null;
  private readonly noteBeacons = new Map<CrystalNoteId, Phaser.GameObjects.Graphics>();
  private completedGlow: Phaser.GameObjects.Graphics | null = null;

  public constructor() {
    super('CrystalGrottoScene');
  }

  private doorOpen = false;

  public override preload(): void {
    super.preload();
    preloadHornsmith(this);
  }

  public create(data: { fromHornsmith?: boolean } = {}): void {
    const saveService = getBrowserSaveService();
    this.story = new CrystalGrottoStoryService(saveService, getBrowserQuestEngine());
    this.createEnvironment(this.story.isGrottoGlowing());
    this.doorOpen = saveService.load()?.world.flags[HORNSMITH_DOOR_FLAG] === true;
    drawWorkshopDoor(this, this.doorOpen);
    if (!this.doorOpen) {
      const { x, y } = GROTTO_WORKSHOP.position;
      drawHornsmith(this, x, y, 0.38);
    }
    const echoPresent = this.story.isGrottoOpen();
    const { colliders, playerSpawn } = CRYSTAL_GROTTO_MAP;
    const arrival = data.fromHornsmith ? GROTTO_WORKSHOP.approachPosition : playerSpawn;
    // Phaser keeps the last start data when the Brook starts this scene without a payload.
    if (data.fromHornsmith) this.sys.settings.data = { ...data, fromHornsmith: false };
    this.initialiseMicroLocation({
      playerTextureKey: PLAYER_TEXTURE_KEY,
      worldBounds: CRYSTAL_GROTTO_MAP.walkableBounds,
      playerSpawn: arrival,
      colliders: echoPresent ? colliders : colliders.filter(({ id }) => id !== 'grotto-echo'),
    });
    if (echoPresent) this.createEcho();
    this.refreshNoteBeacons();
    const instruction = this.noteInstruction();
    if (instruction) this.showMicroLocationFeedback(instruction);
  }

  protected getMicroLocationInteractions(): readonly InteractionTarget[] {
    return [
      {
        id: 'interaction:hornsmith',
        label: this.doorOpen ? 'Workshop' : 'The Hornsmith',
        actionLabel: this.doorOpen ? 'Enter' : 'Talk',
        actionKind: this.doorOpen ? 'enter' : 'talk',
        ...GROTTO_WORKSHOP,
        directArea: { width: 174, height: 176, offsetY: -64 },
        interactionRadius: 145,
        priority: 24,
        result: { type: 'message', title: 'Hornsmith', message: '' },
      },
      {
        id: 'interaction:grotto-echo',
        label: 'Echo',
        actionLabel: 'Talk',
        actionKind: 'talk',
        ...GROTTO_ECHO,
        directArea: { width: 148, height: 128, offsetY: -25 },
        // Her footprint is part of the walking map. Avoid a second stop mid-route.
        blocksMovement: false,
        interactionRadius: 165,
        priority: 23,
        visible: () => this.story?.isGrottoOpen() === true,
        result: { type: 'message', title: 'Echo', message: '' },
      },
      {
        id: 'interaction:grotto-crystalarium-altar',
        label: 'Crystalarium Table',
        actionLabel: 'Play Crystalarium',
        actionKind: 'start',
        position: CRYSTALARIUM_TABLE,
        approachPosition: CRYSTALARIUM_TABLE_APPROACH,
        directArea: { width: CRYSTALARIUM_TABLE.width, height: CRYSTALARIUM_TABLE.height },
        interactionRadius: 134,
        priority: 35,
        result: { type: 'message', title: 'Crystalarium', message: '' },
      },
      {
        id: 'interaction:grotto-exit',
        label: 'Crystal Brook',
        actionLabel: 'Go outside',
        ...GROTTO_EXIT,
        directArea: { width: 205, height: 76, offsetY: 16 },
        interactionRadius: 80,
        priority: 30,
        result: { type: 'message', title: 'Exit', message: '' },
      },
      ...NOTE_INTERACTIONS.map(
        (note): InteractionTarget => ({
          id: note.id,
          label: note.label,
          actionLabel: note.actionLabel,
          position: note.position,
          approachPosition: note.approachPosition,
          directArea: { width: 148, height: 176, offsetY: -60 },
          interactionRadius: note.interactionRadius,
          priority: 20,
          result: { type: 'message', title: note.label, message: '' },
        }),
      ),
      {
        id: 'interaction:grotto-pool',
        label: 'Singing pool',
        actionLabel: 'Listen',
        ...GROTTO_POOL,
        directArea: { width: 346, height: 106 },
        interactionRadius: 128,
        priority: 1,
        result: { type: 'message', title: 'Singing Pool', message: '' },
      },
    ];
  }

  protected activateMicroLocationInteraction(id: string): void {
    if (id === 'interaction:hornsmith') {
      if (!this.story?.hasPlayedSong()) {
        this.speakAsHornsmith('My tools are asleep! Play all three notes with Echo to wake them.');
      } else if (this.doorOpen) {
        this.scene.start('VillageInteriorScene', { service: 'hornsmith' });
      } else {
        this.speakAsHornsmith(
          'Hear that ringing? You woke my hammer! Come inside and pick a design for your horn.',
          () => this.openWorkshop(),
        );
      }
      return;
    }
    if (id === 'interaction:grotto-echo') {
      const message = this.story?.isStoryComplete()
        ? (getValleyLightsEggClue(getBrowserSaveService().load()) ??
          this.story.talkToEcho().message)
        : this.story?.talkToEcho().message;
      this.refreshNoteBeacons();
      if (message)
        getWorldConversationPresenter().startShort(this, 'resident:echo', 'Echo', message);
      return;
    }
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
            : (this.noteInstruction() ?? 'Talk to Echo on the near bank to start the song.')),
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
    this.noteBeacons.clear();
  }

  private playNote(note: CrystalNoteId, position: { x: number; y: number }): void {
    const messages: Record<CrystalNoteId, string> = {
      low: 'Hummm. The broad blue crystal makes a low note you can almost feel through the floor. 💎',
      bright: 'Ping! The aqua crystal answers with a clear bright note above the pool. ✨',
      bell: 'Ting! The little lavender crystal finishes the pattern. All three notes echo back together. 🔔🎵',
    };
    if (this.story && withCrystalNoteRewardAudio(() => this.story?.playCrystalNote(note))) {
      const clue =
        note === 'bell' && this.story.isGrottoGlowing()
          ? getValleyLightsEggClue(getBrowserSaveService().load())
          : null;
      this.refreshNoteBeacons();
      this.showMicroLocationFeedback(clue ?? this.noteInstruction() ?? messages[note]);
      this.playCrystalBurst(position, note === 'bell');
      this.completedGlow?.setVisible(this.story.isGrottoGlowing());
      return;
    }
    this.showMicroLocationFeedback(
      this.story?.isStoryComplete()
        ? `${messages[note]} The grotto already knows where this note belongs.`
        : (this.noteInstruction() ?? 'Talk to Echo on the near bank before playing the song.'),
    );
  }

  private speakAsHornsmith(message: string, onComplete?: () => void): void {
    getWorldConversationPresenter().startShort(this, HORNSMITH_SPEAKER, 'The Hornsmith', message, {
      onComplete,
    });
  }

  private openWorkshop(): void {
    const store = getBrowserSaveService();
    const save = store.load();
    if (save) {
      const flags = { ...save.world.flags, [HORNSMITH_DOOR_FLAG]: true };
      const result = store.saveWithResult({ ...save, world: { ...save.world, flags } });
      if (result.status === 'saved') {
        this.scene.restart({ fromHornsmith: true });
        return;
      }
    }
    this.speakAsHornsmith('The door is stuck. Please try again.');
  }

  private createEcho(): void {
    const echo = R6_SUPPORTING_RESIDENTS.find(({ id }) => id === 'resident:echo');
    if (!echo) return;
    const size = resolveSupportingResidentDisplaySize(0.96);
    const sprite = createSupportingResidentSprite(this, echo)
      .setPosition(GROTTO_ECHO.position.x, GROTTO_ECHO.position.y)
      .setDisplaySize(size.width, size.height)
      .setDepth(7)
      .setName('supporting-resident:resident:echo');
    followUnicornNameTag(sprite, echo.name, 0x9be8fa);
  }

  private noteInstruction(): string | null {
    const next = this.story?.getNextNote();
    const note = NOTE_INTERACTIONS.find(({ note }) => note === next);
    return note ? `Tap ${note.label} to play the next note.` : null;
  }

  private refreshNoteBeacons(): void {
    const active = this.story?.getNextNote();
    for (const [note, beacon] of this.noteBeacons) beacon.setVisible(note === active);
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

  private createEnvironment(glowing: boolean): void {
    drawCrystalGrottoChamber(this);

    const crystals = [
      { width: 80, height: 110, colour: 0x65caff, shadow: 0x3558b7, name: 'low-crystal' },
      { width: 62, height: 134, colour: 0x5ff3d6, shadow: 0x1c939c, name: 'bright-crystal' },
      { width: 56, height: 88, colour: 0xd1a2ff, shadow: 0x7647b9, name: 'bell-crystal' },
    ] as const;
    NOTE_INTERACTIONS.forEach(({ note, position: { x, y } }, index) => {
      const crystal = crystals[index];
      const art = this.add.graphics().setPosition(x, y).setName(`crystal-grotto:${crystal.name}`);
      const palette = {
        face: crystal.colour,
        light: 0xe8faff,
        shadow: crystal.shadow,
        glimmer: crystal.colour,
      };
      art.fillStyle(crystal.colour, 0.12).fillEllipse(0, -29, crystal.width * 2.6, 108);
      drawResonancePlinth(art, crystal.width, crystal.colour);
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
      const beacon = this.add.graphics({ x, y }).setDepth(2);
      beacon.lineStyle(3, 0xffdb91, 0.9).strokeEllipse(0, 4, crystal.width + 62, 34);
      beacon.lineStyle(2, 0xffeeb8, 0.58).strokeEllipse(0, 5, crystal.width + 81, 45);
      beacon.fillStyle(0xfff7c4).fillCircle(24, -crystal.height + 2, 5);
      beacon.fillRect(27, -crystal.height - 14, 2, 16);
      beacon.fillTriangle(
        28,
        -crystal.height - 14,
        38,
        -crystal.height - 9,
        28,
        -crystal.height - 6,
      );
      this.tweens.add({
        targets: beacon,
        alpha: 0.48,
        duration: 780,
        yoyo: true,
        repeat: -1,
      });
      this.noteBeacons.set(note, beacon);
      art.fillStyle(0x29204d).fillCircle(0, 11, 17);
      art.lineStyle(2, 0xffdf91).strokeCircle(0, 11, 15);
      this.add
        .text(x, y + 11, String(index + 1), {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '19px',
          fontStyle: 'bold',
          color: '#fff7d7',
        })
        .setOrigin(0.5)
        .setDepth(3);
    });
    const table = this.add
      .graphics({
        x: CRYSTALARIUM_TABLE.x,
        y: CRYSTALARIUM_TABLE.y,
      })
      .setName('crystal-grotto:crystalarium-altar')
      .setDepth(18);
    drawCrystalariumTable(table);
    createNotificationLabel(
      this,
      table.x,
      table.y - CRYSTALARIUM_TABLE.height / 2 - 18,
      'Crystalarium',
    ).setDepth(18);
    this.completedGlow = this.add.graphics().setName('crystal-grotto:completed-glow');
    for (const note of NOTE_INTERACTIONS) {
      this.completedGlow
        .fillStyle(0xffe9a7, 0.29)
        .fillEllipse(note.position.x, note.position.y + 6, 125, 26)
        .lineStyle(2, 0xffebc2, 0.75)
        .strokeEllipse(note.position.x, note.position.y + 6, 125, 26);
    }
    this.completedGlow.setVisible(glowing);
    const exit = this.add.graphics(GROTTO_EXIT.position).setName('crystal-grotto:exit');
    for (let step = 0; step < 4; step += 1) {
      const width = 164 + step * 21;
      exit.fillStyle(0x4a4058).fillRoundedRect(-width / 2, step * 11 - 18, width, 17, 6);
      exit.fillStyle(0xaa958b).fillRoundedRect(-width / 2, step * 11 - 20, width, 11, 6);
    }
    exit.lineStyle(5, 0xffe7a7).lineBetween(-15, -7, 0, 2).lineBetween(0, 2, 15, -7);
  }
}
