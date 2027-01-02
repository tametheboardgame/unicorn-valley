import type Phaser from 'phaser';
import { ECHO_CRYSTAL_SONG_QUEST_ID } from '../../content/r6CrystalBrookDepthContent';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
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
import {
  CRYSTAL_BROOK_GROTTO_THRESHOLD,
  setCrystalBrookPlayerSpawn,
} from '../world/CrystalBrookMap';
import { drawCrystalGrottoChamber } from '../world/CrystalGrottoArt';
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
  private showSong: ReturnType<typeof drawCrystalGrottoChamber> | null = null;

  public constructor() {
    super('CrystalGrottoScene');
  }

  private doorOpen = false;

  public override preload(): void {
    super.preload();
    preloadHornsmith(this);
  }

  public create(data: { fromHornsmith?: boolean; fromCrystalarium?: boolean } = {}): void {
    const saveService = getBrowserSaveService();
    this.story = new CrystalGrottoStoryService(saveService, getBrowserQuestEngine());
    this.doorOpen = saveService.load()?.world.flags[HORNSMITH_DOOR_FLAG] === true;
    this.showSong = drawCrystalGrottoChamber(this, this.doorOpen);
    createNotificationLabel(
      this,
      CRYSTALARIUM_TABLE.x,
      CRYSTALARIUM_TABLE.y - CRYSTALARIUM_TABLE.height / 2 - 18,
      'Crystalarium',
    ).setDepth(18);
    if (!this.doorOpen) {
      const { x, y } = GROTTO_WORKSHOP.position;
      drawHornsmith(this, x, y, 0.38);
    }
    const echoPresent = this.story.isGrottoOpen();
    const { colliders, playerSpawn } = CRYSTAL_GROTTO_MAP;
    const arrival = data.fromCrystalarium
      ? CRYSTALARIUM_TABLE_APPROACH
      : data.fromHornsmith
        ? GROTTO_WORKSHOP.returnPosition
        : playerSpawn;
    // These return arrivals are consumed once; Phaser retains the last start data
    // when the Brook starts this scene without a payload.
    if (data.fromHornsmith || data.fromCrystalarium) {
      this.sys.settings.data = { ...data, fromHornsmith: false, fromCrystalarium: false };
    }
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
        ...(this.doorOpen && {
          position: { x: GROTTO_WORKSHOP.position.x, y: GROTTO_WORKSHOP.approachPosition.y },
          doorContact: GROTTO_WORKSHOP.doorContact,
          directArea: { width: 174, height: 176, offsetY: -141 },
          activationMode: 'walk-through' as const,
          doorDirection: 'up' as const,
          interactionRadius: 34,
          worldAffordance: false,
        }),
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
        actionLabel: this.story?.isOfferingReady() ? 'Make an offering' : 'Play Crystalarium',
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
        doorDirection: 'down',
        label: 'Crystal Brook',
        actionLabel: 'Go outside',
        ...GROTTO_EXIT,
        position: { x: GROTTO_EXIT.position.x, y: GROTTO_EXIT.position.y - 3 },
        directArea: { width: 205, height: 76, offsetY: 19 },
        actionKind: 'enter',
        activationMode: 'walk-through',
        interactionRadius: 34,
        worldAffordance: false,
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
      if (!this.story?.canEnterGrotto()) {
        this.showMicroLocationFeedback('Talk to Echo in Crystal Brook before making an offering.');
        return;
      }
      const firstOffering = this.story.isOfferingReady();
      void launchMiniGame(this, {
        gameId: 'crystalarium',
        variantId: firstOffering ? 'opening-melody' : 'resonance-patterns',
        source: 'world',
        // Restart this chamber after an opening lesson: Echo's position, note beacons
        // and collider are derived from the newly persisted step, not stale suspended art.
        ...(firstOffering && {
          returnTarget: {
            sceneKey: 'CrystalGrottoScene',
            mode: 'start',
            payload: { fromCrystalarium: true },
          },
        }),
        worldContext: {
          locationId: 'crystal-grotto',
          interactionId: 'crystalarium-altar',
          ...(firstOffering && { questContext: ECHO_CRYSTAL_SONG_QUEST_ID }),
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
    this.showSong = null;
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
      if (!isReducedMotionEnabled()) this.playCrystalBurst(position, note === 'bell');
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
    if (this.story?.isOfferingReady()) {
      return 'Make your first Crystalarium offering at the table. Echo will meet you by the singing pool.';
    }
    const next = this.story?.getNextNote();
    const note = NOTE_INTERACTIONS.find(({ note }) => note === next);
    return note ? `Tap ${note.label} to play the next note.` : null;
  }

  private refreshNoteBeacons(): void {
    if (this.story) this.showSong?.(this.story.getNextNote(), this.story.isGrottoGlowing());
  }

  private playCrystalBurst(position: { x: number; y: number }, grand: boolean): void {
    // Short-lived shapes avoid rasterising and uploading a text texture for
    // each glint when a crystal answers.
    const count = grand ? 10 : 6;
    const colour = grand ? 0xfff1a8 : 0xc9f7ff;
    for (let index = 0; index < count; index += 1) {
      const sparkle =
        index % 2 === 0
          ? this.add.star(position.x, position.y, 4, grand ? 4 : 3, grand ? 13 : 10, colour)
          : this.add.circle(position.x, position.y, grand ? 3 : 2, colour);
      sparkle.setDepth(30);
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
}
