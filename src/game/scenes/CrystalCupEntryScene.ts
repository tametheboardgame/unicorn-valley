import Phaser from 'phaser';
import { CRYSTAL_CASCADE_RACE_ID } from '../../content/r5RaceIds';
import { getWorldConversationPresenter } from '../dialogue/WorldConversationPresenter';
import { InputController } from '../input/InputController';
import { KeyboardInputAdapter } from '../input/KeyboardInputAdapter';
import { PointerTouchInputAdapter } from '../input/PointerTouchInputAdapter';
import { shouldShowTouchMovementPad, TouchMovementPad } from '../input/TouchMovementPad';
import { isInteractionModalActive } from '../interaction/InteractionModalState';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { PlayerEntity } from '../player/PlayerEntity';
import { DEFAULT_PLAYER_SPEED, resolvePlayerMovement } from '../player/PlayerMovement';
import { parseUnicornAppearance } from '../player/UnicornAppearance';
import { createUnicornAppearanceTexture } from '../player/UnicornAppearanceRenderer';
import { R6_SUPPORTING_RESIDENTS } from '../population/R6SupportingResidentContent';
import { createSupportingResidentSprite } from '../population/SupportingResidentArt';
import {
  crystalRacewayPlaytest,
  crystalRacewayPlaytestUnlock,
} from '../racing/CrystalRacewayPlaytest';
import { RAINBOW_RUN_NPC_RACERS } from '../racing/RaceCompetition';
import { createRaceCourseGate } from '../racing/RaceCourseGateArt';
import { createRaceNameTag } from '../racing/RaceInterface';
import { launchRainbowRunRace } from '../racing/RaceMiniGameAdapter';
import { getCrystalCascadeUnlockState } from '../racing/RaceProgression';
import { getBrowserSaveService } from '../save/browserSaveService';
import { saveLocationCheckpoint } from '../save/saveLocationCheckpoint';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import {
  CRYSTAL_BROOK_CRYSTAL_CUP_THRESHOLD,
  CRYSTAL_BROOK_LOCATION_ID,
  setCrystalBrookPlayerSpawn,
} from '../world/CrystalBrookMap';
import { CRYSTAL_CUP_CLUBHOUSE, CRYSTAL_CUP_CLUBHOUSE_MAP } from '../world/CrystalCupClubhouseMap';
import {
  createCrystalRacewayClubhouse,
  createCrystalRacewayPlaza,
} from '../world/CrystalCupHubArt';
import {
  CRYSTAL_CUP_CLUBHOUSE_DATA,
  CRYSTAL_CUP_HUB_LAYOUT,
  CRYSTAL_CUP_HUB_LOCATION_ID,
  CRYSTAL_CUP_HUB_MAP,
  resetCrystalCupHubPlayerSpawn,
} from '../world/CrystalCupHubMap';
import { worldDepthForY } from '../world/WorldDepth';

const PLAYER_TEXTURE_KEY = 'player-unicorn-crystal-cup-hub';

interface RacewayEntry {
  clubhouse?: boolean;
  fromClubhouse?: boolean;
}

const RACEWAY_RIVALS = {
  plaza: {
    racer: RAINBOW_RUN_NPC_RACERS[1],
    residentId: 'resident:clover',
    position: CRYSTAL_CUP_HUB_LAYOUT.clover,
    line: 'I’ve been practising on these shiny paths. See if you can keep up!',
  },
  clubhouse: {
    racer: RAINBOW_RUN_NPC_RACERS[2],
    residentId: 'resident:breeze',
    position: CRYSTAL_CUP_CLUBHOUSE.breeze,
    line: 'I’m quick on the straights. You might catch me at the next jump!',
  },
} as const;

export class CrystalCupEntryScene extends Phaser.Scene {
  private inClubhouse = false;
  private inputController: InputController | null = null;
  private pointerInput: PointerTouchInputAdapter | null = null;
  private touchMovementPad: TouchMovementPad | null = null;
  private player: PlayerEntity | null = null;

  public constructor() {
    super('CrystalCupEntryScene');
  }

  public create(entry: RacewayEntry = {}): void {
    this.inClubhouse = entry.clubhouse === true;
    this.data.set(CRYSTAL_CUP_CLUBHOUSE_DATA, this.inClubhouse);
    const map = this.inClubhouse ? CRYSTAL_CUP_CLUBHOUSE_MAP : CRYSTAL_CUP_HUB_MAP;
    if (this.inClubhouse) {
      createCrystalRacewayClubhouse(this);
    } else {
      createCrystalRacewayPlaza(this);
      const { x, y } = CRYSTAL_CUP_HUB_LAYOUT.raceGate.approach;
      createRaceCourseGate(this, x, y, 'Crystal Cascade', 0x91cfed)
        .setDepth(worldDepthForY(y))
        .setName('crystal-cup-hub:cascade-gate');
    }

    const saveService = getBrowserSaveService();
    const save = saveLocationCheckpoint(saveService, CRYSTAL_CUP_HUB_LOCATION_ID);
    const appearance = parseUnicornAppearance(save.profile.appearance);
    createUnicornAppearanceTexture(this, PLAYER_TEXTURE_KEY, appearance);

    this.physics.world.setBounds(
      map.margin,
      map.margin,
      map.width - map.margin * 2,
      map.height - map.margin * 2,
    );

    const spawn = entry.fromClubhouse
      ? CRYSTAL_CUP_HUB_LAYOUT.clubhouse.returnPoint
      : { ...map.playerSpawn };
    if (!this.inClubhouse) resetCrystalCupHubPlayerSpawn();
    this.player = new PlayerEntity(this, spawn.x, spawn.y, PLAYER_TEXTURE_KEY);
    this.player.sprite.setDisplaySize(112, 92);
    this.player.sprite.setDepth(worldDepthForY(this.player.sprite.y, 0.5));
    const obstacles = map.colliders.map(({ id, x, y, width, height }) =>
      this.physics.add
        .staticImage(x, y, '__WHITE')
        .setName(id)
        .setDisplaySize(width, height)
        .setVisible(false)
        .refreshBody(),
    );
    this.physics.add.collider(this.player.sprite, obstacles);

    this.pointerInput = new PointerTouchInputAdapter();
    this.inputController = new InputController([new KeyboardInputAdapter(this), this.pointerInput]);
    if (
      shouldShowTouchMovementPad(
        globalThis.navigator?.maxTouchPoints ?? 0,
        'ontouchstart' in globalThis,
      )
    ) {
      this.touchMovementPad = new TouchMovementPad(this, this.pointerInput);
    }

    getSceneInteractionRegistry(this).replaceOwnerTargets(
      'crystal-cup-hub',
      this.inClubhouse ? this.createClubhouseInteractions() : this.createInteractions(),
    );

    this.cameras.main.setBackgroundColor('#9edfe6');
    this.cameras.main.setBounds(0, 0, map.width, map.height);
    this.cameras.main.startFollow(this.player.sprite, true, 0.11, 0.11);
    this.cameras.main.setDeadzone(260, 150);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.touchMovementPad?.destroy();
      this.touchMovementPad = null;
      this.inputController?.destroy();
      this.inputController = null;
      this.pointerInput = null;
      this.player = null;
      getSceneInteractionRegistry(this).clearOwner('crystal-cup-hub');
    });
  }

  public update(time: number): void {
    if (!this.inputController || !this.player) {
      return;
    }

    this.inputController.update();

    if (isInteractionModalActive(this)) {
      this.player.applyMovement(
        resolvePlayerMovement(0, 0, DEFAULT_PLAYER_SPEED, this.player.getFacing()),
      );
      this.player.updatePresentation(time);
      return;
    }

    const movement = resolvePlayerMovement(
      this.inputController.getAxis('MOVE_X'),
      this.inputController.getAxis('MOVE_Y'),
      DEFAULT_PLAYER_SPEED,
      this.player.getFacing(),
    );
    this.player.applyMovement(movement);
    this.player.updatePresentation(time);
    this.player.sprite.setDepth(worldDepthForY(this.player.sprite.y, 0.5));

    const exit = CRYSTAL_CUP_HUB_LAYOUT.brookExit.position;
    if (
      !this.inClubhouse &&
      Math.abs(this.player.sprite.x - exit.x) <= 110 &&
      this.player.sprite.y >= exit.y - 40
    ) {
      this.exitToBrook();
      return;
    }

    if (this.inputController.justPressed('BACK')) {
      if (this.inClubhouse) this.leaveClubhouse();
      else this.exitToBrook();
    }
  }

  private createInteractions(): readonly InteractionTarget[] {
    return [
      {
        id: 'interaction:crystal-cup-clubhouse',
        label: 'Crystal Cup Clubhouse',
        actionLabel: 'Enter Clubhouse',
        actionKind: 'enter',
        position: CRYSTAL_CUP_HUB_LAYOUT.clubhouse.approach,
        interactionRadius: 122,
        priority: 25,
        result: { type: 'callback', activate: () => this.scene.restart({ clubhouse: true }) },
      },
      {
        id: 'interaction:crystal-cup-hub-exit',
        label: 'Crystal Brook',
        actionLabel: 'Return to Brook',
        actionKind: 'enter',
        position: CRYSTAL_CUP_HUB_LAYOUT.brookExit.approach,
        interactionRadius: 165,
        priority: 25,
        result: { type: 'callback', activate: () => this.exitToBrook() },
      },
      {
        id: 'interaction:crystal-cup-hub-start',
        label: 'Crystal Cascade',
        actionLabel: 'Start race',
        actionKind: 'start',
        position: CRYSTAL_CUP_HUB_LAYOUT.raceGate.approach,
        interactionRadius: 180,
        priority: 30,
        visible: () => this.getRaceUnlock().unlocked,
        result: { type: 'callback', activate: () => this.startRace() },
      },
      {
        id: 'interaction:crystal-cup-hub-clue',
        label: 'Crystal Cascade',
        actionLabel: 'Check unlock',
        actionKind: 'inspect',
        position: CRYSTAL_CUP_HUB_LAYOUT.raceGate.approach,
        interactionRadius: 180,
        priority: 30,
        visible: () => !this.getRaceUnlock().unlocked,
        result: {
          type: 'callback',
          activate: () => getWorldFeedbackPresenter(this).showGuidance(this.getRaceUnlock().clue),
        },
      },
      ...this.createRacerInteractions(),
    ] satisfies readonly InteractionTarget[];
  }

  private createClubhouseInteractions(): readonly InteractionTarget[] {
    return [
      {
        id: 'interaction:crystal-cup-clubhouse-exit',
        label: 'Raceway plaza',
        actionLabel: 'Leave Clubhouse',
        actionKind: 'enter',
        position: CRYSTAL_CUP_CLUBHOUSE.exit,
        interactionRadius: 80,
        priority: 25,
        result: { type: 'callback', activate: () => this.leaveClubhouse() },
      },
      ...this.createRacerInteractions(),
    ];
  }

  private createRacerInteractions(): InteractionTarget[] {
    const { racer, residentId, position, line } = this.inClubhouse
      ? RACEWAY_RIVALS.clubhouse
      : RACEWAY_RIVALS.plaza;
    const resident = R6_SUPPORTING_RESIDENTS.find(({ id }) => id === residentId);
    if (!resident) return [];

    const depth = worldDepthForY(position.y);
    createSupportingResidentSprite(this, resident)
      .setPosition(position.x, position.y)
      .setFlipX(this.inClubhouse)
      .setDepth(depth)
      .setName(`crystal-cup-hub:racer:${racer.id}`);
    createRaceNameTag(this, position.x, position.y - 72, resident.name, racer.tint, depth + 1);
    return [
      {
        id: `interaction:crystal-cup-racer:${racer.id}`,
        label: resident.name,
        actionLabel: 'Talk',
        actionKind: 'talk',
        position,
        interactionRadius: 115,
        priority: 24,
        result: {
          type: 'callback',
          activate: () =>
            getWorldConversationPresenter().startShort(this, resident.id, resident.name, line),
        },
      },
    ];
  }

  private leaveClubhouse(): void {
    this.scene.restart({ fromClubhouse: true });
  }

  private getRaceUnlock(): { unlocked: boolean; clue: string } {
    if (crystalRacewayPlaytest) return crystalRacewayPlaytestUnlock;
    const saveService = getBrowserSaveService();
    const save = saveService.load() ?? saveService.createNewGame();
    return getCrystalCascadeUnlockState(save);
  }

  private startRace(): void {
    const unlock = this.getRaceUnlock();
    if (!unlock.unlocked) {
      getWorldFeedbackPresenter(this).showGuidance(unlock.clue);
      return;
    }

    void launchRainbowRunRace(this, {
      courseId: CRYSTAL_CASCADE_RACE_ID,
      returnScene: 'CrystalCupEntryScene',
      worldContext: {
        locationId: 'crystal-cup-hub',
        interactionId: 'interaction:crystal-cup-hub-start',
      },
    });
  }

  private exitToBrook(): void {
    setCrystalBrookPlayerSpawn(CRYSTAL_BROOK_CRYSTAL_CUP_THRESHOLD.approach);
    saveLocationCheckpoint(getBrowserSaveService(), CRYSTAL_BROOK_LOCATION_ID);
    this.scene.start('CrystalBrookScene');
  }
}
