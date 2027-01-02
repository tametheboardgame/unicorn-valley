import { hasPlayedCrystalSong } from './CrystalSongProgress';
import {
  BROOK_REFLECTION_POOL_DISCOVERY_ID,
  BROOK_STEPPING_CHIME_DISCOVERY_ID,
  BROOK_WATERFALL_RAINBOW_DISCOVERY_ID,
  CRYSTALARIUM_OPENING_DISCOVERY_ID,
  CRYSTAL_GROTTO_BELL_NOTE_DISCOVERY_ID,
  CRYSTAL_GROTTO_BRIGHT_NOTE_DISCOVERY_ID,
  CRYSTAL_GROTTO_CHAMBER_DISCOVERY_ID,
  CRYSTAL_GROTTO_GLOWING_FLAG,
  CRYSTAL_GROTTO_LOW_NOTE_DISCOVERY_ID,
  CRYSTAL_GROTTO_SONG_DISCOVERY_ID,
  ECHO_CRYSTAL_SONG_ACTIVE_FLAG,
  ECHO_CRYSTAL_SONG_COMPLETE_FLAG,
  ECHO_CRYSTAL_SONG_QUEST_ID,
} from '../../content/r6CrystalBrookDepthContent';
import { DiscoveryService } from '../discovery/DiscoveryService';
import { getGrottoGateAccess } from '../minigames/crystalarium/CrystalariumGrottoGate';
import { type GameEventMap, type TypedEventBus, gameEventBus } from '../events/GameEventBus';
import { getQuestStepId, type QuestEngine } from '../quests/QuestEngine';
import type { SaveService } from '../save/SaveService';

export type CrystalNoteId = 'low' | 'bright' | 'bell';

export type CrystalSongState =
  | 'started'
  | 'find-low-note'
  | 'find-bright-note'
  | 'find-bell-note'
  | 'complete';

export interface CrystalSongResult {
  state: CrystalSongState;
  message: string;
}

const NOTE_DISCOVERY_IDS = {
  low: CRYSTAL_GROTTO_LOW_NOTE_DISCOVERY_ID,
  bright: CRYSTAL_GROTTO_BRIGHT_NOTE_DISCOVERY_ID,
  bell: CRYSTAL_GROTTO_BELL_NOTE_DISCOVERY_ID,
} as const;

const NOTE_STEP_INDEX = {
  low: 3,
  bright: 4,
  bell: 5,
} as const;

export class CrystalGrottoStoryService {
  private readonly discoveries: DiscoveryService;

  public constructor(
    private readonly saveService: SaveService,
    private readonly quests: QuestEngine,
    events: TypedEventBus<GameEventMap> = gameEventBus,
  ) {
    this.discoveries = new DiscoveryService(saveService, events);
  }

  public talkToEcho(): CrystalSongResult {
    let progress = this.quests.getProgress(ECHO_CRYSTAL_SONG_QUEST_ID);
    if (progress.status === 'not-started') {
      this.quests.startQuest(ECHO_CRYSTAL_SONG_QUEST_ID);
      this.discoveries.unlockDiscovery(CRYSTAL_GROTTO_CHAMBER_DISCOVERY_ID);
      const save = this.saveService.load();
      if (save && save.world.flags[ECHO_CRYSTAL_SONG_ACTIVE_FLAG] !== true) {
        this.saveService.save({
          ...save,
          world: {
            ...save.world,
            flags: { ...save.world.flags, [ECHO_CRYSTAL_SONG_ACTIVE_FLAG]: true },
          },
        });
      }
    }

    progress = this.quests.getProgress(ECHO_CRYSTAL_SONG_QUEST_ID);
    if (progress.status === 'completed') {
      return {
        state: 'complete',
        message:
          'Echo listens to the glowing grotto. “There it is again. The Brook kept our three notes and tucked them into its own song.”',
      };
    }

    if (progress.currentStepId === getQuestStepId(ECHO_CRYSTAL_SONG_QUEST_ID, 1)) {
      if (!this.isGrottoOpen()) {
        return {
          state: 'started',
          message:
            'See the arch with the golden notes? Go inside and play Crystalarium at the table. Grow and merge matching crystals, then make your first offering. I’ll meet you by the singing pool.',
        };
      }
      // Some earlier saves already opened the arch before this quest was started.
      this.discoveries.unlockDiscovery(CRYSTALARIUM_OPENING_DISCOVERY_ID);
    }
    const next = this.getNextNote();
    if (next === 'low') {
      return {
        state: 'find-low-note',
        message:
          'Let’s play the crystals around this pool. Start with number 1, the broad blue crystal on the left.',
      };
    }
    if (next === 'bright') {
      return {
        state: 'find-bright-note',
        message:
          'Good! Follow the path around the pool to number 2, the tall aqua crystal at the back.',
      };
    }
    return {
      state: 'find-bell-note',
      message: 'One more! Tap number 3, the little lavender crystal on the right.',
    };
  }

  public getNextNote(): CrystalNoteId | null {
    const step = this.quests.getProgress(ECHO_CRYSTAL_SONG_QUEST_ID).currentStepId;
    for (const note of ['low', 'bright', 'bell'] as const) {
      if (step === getQuestStepId(ECHO_CRYSTAL_SONG_QUEST_ID, NOTE_STEP_INDEX[note])) {
        return note;
      }
    }
    return null;
  }

  public playCrystalNote(note: CrystalNoteId): boolean {
    const progress = this.quests.getProgress(ECHO_CRYSTAL_SONG_QUEST_ID);
    if (
      progress.status !== 'active' ||
      progress.currentStepId !== getQuestStepId(ECHO_CRYSTAL_SONG_QUEST_ID, NOTE_STEP_INDEX[note])
    ) {
      return false;
    }

    this.discoveries.unlockDiscovery(NOTE_DISCOVERY_IDS[note]);
    if (note === 'bell') {
      this.discoveries.unlockDiscovery(CRYSTAL_GROTTO_SONG_DISCOVERY_ID);
    }
    return true;
  }

  public discoverWaterfallRainbow(): boolean {
    return this.unlockOnce(BROOK_WATERFALL_RAINBOW_DISCOVERY_ID);
  }

  public discoverReflectionPool(): boolean {
    return this.unlockOnce(BROOK_REFLECTION_POOL_DISCOVERY_ID);
  }

  public discoverSteppingChime(): boolean {
    return this.unlockOnce(BROOK_STEPPING_CHIME_DISCOVERY_ID);
  }

  public isGrottoOpen(): boolean {
    return getGrottoGateAccess(this.saveService.load()).unlocked;
  }

  /** The first conversation opens physical access to the altar, without awarding the resonance. */
  public canEnterGrotto(): boolean {
    return this.isGrottoOpen() || this.isOfferingReady();
  }

  public isOfferingReady(): boolean {
    const progress = this.quests.getProgress(ECHO_CRYSTAL_SONG_QUEST_ID);
    return (
      !this.isGrottoOpen() &&
      progress.status === 'active' &&
      progress.currentStepId === getQuestStepId(ECHO_CRYSTAL_SONG_QUEST_ID, 1)
    );
  }

  public hasPlayedSong(): boolean {
    return hasPlayedCrystalSong(this.saveService.load());
  }

  public isGrottoGlowing(): boolean {
    return this.saveService.load()?.world.flags[CRYSTAL_GROTTO_GLOWING_FLAG] === true;
  }

  public isStoryComplete(): boolean {
    return this.saveService.load()?.world.flags[ECHO_CRYSTAL_SONG_COMPLETE_FLAG] === true;
  }

  private unlockOnce(discoveryId: Parameters<DiscoveryService['unlockDiscovery']>[0]): boolean {
    if (this.discoveries.hasDiscovery(discoveryId)) {
      return false;
    }
    this.discoveries.unlockDiscovery(discoveryId);
    return true;
  }
}
