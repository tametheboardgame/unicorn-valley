import Phaser from 'phaser';
import { NOVA_FIRST_RACE_QUEST_ID } from '../../content/r3Quests';
import { SUNRISE_SPRINT_RACE_ID } from '../../content/r3RaceIds';
import { getWorldConversationPresenter } from '../dialogue/WorldConversationPresenter';
import { gameEventBus } from '../events/GameEventBus';
import { InputController } from '../input/InputController';
import { KeyboardInputAdapter } from '../input/KeyboardInputAdapter';
import { PointerTouchInputAdapter } from '../input/PointerTouchInputAdapter';
import { shouldShowTouchMovementPad, TouchMovementPad } from '../input/TouchMovementPad';
import { isInteractionModalActive } from '../interaction/InteractionModalState';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { PlayerEntity } from '../player/PlayerEntity';
import { DEFAULT_PLAYER_SPEED, resolvePlayerMovement } from '../player/PlayerMovement';
import { DEFAULT_UNICORN_APPEARANCE, parseUnicornAppearance } from '../player/UnicornAppearance';
import { createUnicornAppearanceTexture } from '../player/UnicornAppearanceRenderer';
import { RAINBOW_RUN_NPC_RACERS } from '../racing/RaceCompetition';
import { createRaceNameTag } from '../racing/RaceInterface';
import { launchRainbowRunRace } from '../racing/RaceMiniGameAdapter';
import { getNovaRaceClue, isSunriseSprintUnlocked } from '../racing/RaceProgression';
import { getRainbowCupPoints } from '../racing/RainbowCupPoints';
import { getBrowserSaveService } from '../save/browserSaveService';
import { saveLocationCheckpoint } from '../save/saveLocationCheckpoint';
import type { SaveGame } from '../save/saveSchema';
import { getNovaFirstRacePhase } from '../story/NovaFirstRaceStory';
import { startNovaConversation } from '../story/WorldStoryConversations';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import { createNovaPresentationSprite } from '../visual/NovaPresentation';
import { CoreNpcPresenceService, NOVA_CHARACTER_ID } from '../world/CoreNpcPresenceService';
import type { TraversalMapDefinition } from '../world/MapTraversal';
import {
  RAINBOW_MEADOW_LOCATION_ID,
  RAINBOW_MEADOW_MAP,
  setRainbowMeadowPlayerSpawn,
} from '../world/RainbowMeadowMap';
import { createRainbowRunClubhouseArt, createRainbowRunHubArt } from '../world/RainbowRunHubArt';
import {
  RAINBOW_RUN_CLUBHOUSE,
  RAINBOW_RUN_CLUBHOUSE_DATA,
  RAINBOW_RUN_CLUBHOUSE_MAP,
  RAINBOW_RUN_HUB_LAYOUT,
  RAINBOW_RUN_HUB_LOCATION_ID,
  RAINBOW_RUN_HUB_MAP,
  resetRainbowRunHubPlayerSpawn,
} from '../world/RainbowRunHubMap';
import { worldDepthForY } from '../world/WorldDepth';
import { bindSceneLifecycle } from './SceneLifecycleScope';

const COLLISION_TEXTURE_KEY = 'rainbow-run-hub-collision-pixel';
const PLAYER_TEXTURE_KEY = 'player-unicorn-rainbow-run-hub';

interface HubEntry {
  clubhouse?: boolean;
  fromClubhouse?: boolean;
}

const HUB_RACERS = [
  {
    racer: RAINBOW_RUN_NPC_RACERS[1],
    clubhousePosition: RAINBOW_RUN_CLUBHOUSE.racers[0],
    plazaPosition: RAINBOW_RUN_HUB_LAYOUT.racers[0],
    body: 'mint',
    mane: 'gold',
    boast: 'My lucky clover says I’ll come first. Fancy proving it wrong?',
    tip: 'I like a steady pace. At Sunrise Sprint, jump a little before you reach a log.',
    strength:
      'I keep a steady pace around the course. Breeze starts faster, but I try to make every jump count.',
  },
  {
    racer: RAINBOW_RUN_NPC_RACERS[2],
    clubhousePosition: RAINBOW_RUN_CLUBHOUSE.racers[1],
    plazaPosition: RAINBOW_RUN_HUB_LAYOUT.racers[1],
    body: 'sky',
    mane: 'plum',
    boast: 'You’ll never catch me! Well, unless you’ve been practising your jumps.',
    tip: 'Try both Meadow races. Every finish gets you closer to the Crystal Cup.',
    strength: 'I set a quick pace on the straight. Logs are tricky when I’m going that fast!',
  },
] as const;

export class RainbowRunEntryScene extends Phaser.Scene {
  private inClubhouse = false;
  private inputController: InputController | null = null;
  private pointerInput: PointerTouchInputAdapter | null = null;
  private touchMovementPad: TouchMovementPad | null = null;
  private player: PlayerEntity | null = null;
  private collisionGroup: Phaser.Physics.Arcade.StaticGroup | null = null;

  public constructor() {
    super('RainbowRunEntryScene');
  }

  public create(entry: HubEntry = {}): void {
    this.inClubhouse = entry.clubhouse === true;
    this.data.set(RAINBOW_RUN_CLUBHOUSE_DATA, this.inClubhouse);
    const map = this.inClubhouse ? RAINBOW_RUN_CLUBHOUSE_MAP : RAINBOW_RUN_HUB_MAP;
    if (this.inClubhouse) {
      createRainbowRunClubhouseArt(this);
    } else {
      createRainbowRunHubArt(this);
      this.createNova();
    }
    this.ensureCollisionTexture();

    const saveService = getBrowserSaveService();
    const save = saveLocationCheckpoint(saveService, RAINBOW_RUN_HUB_LOCATION_ID);
    const appearance = parseUnicornAppearance(save.profile.appearance);
    createUnicornAppearanceTexture(this, PLAYER_TEXTURE_KEY, appearance);

    this.physics.world.setBounds(
      map.margin,
      map.margin,
      map.width - map.margin * 2,
      map.height - map.margin * 2,
    );

    this.collisionGroup = this.createCollisionMap(map);
    const spawn = entry.fromClubhouse
      ? RAINBOW_RUN_HUB_LAYOUT.clubhouse.returnPoint
      : { ...map.playerSpawn };
    if (!this.inClubhouse) resetRainbowRunHubPlayerSpawn();
    this.player = new PlayerEntity(this, spawn.x, spawn.y, PLAYER_TEXTURE_KEY);
    this.player.sprite.setDisplaySize(112, 92);
    this.player.sprite.setDepth(worldDepthForY(this.player.sprite.y, 0.5));
    this.physics.add.collider(this.player.sprite, this.collisionGroup);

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
    const interactions = getSceneInteractionRegistry(this);
    interactions.replaceOwnerTargets(
      'rainbow-run-hub',
      this.inClubhouse ? this.createClubhouseInteractions() : this.createInteractions(),
    );
    const publishGate = (progress: SaveGame): void => {
      interactions.replaceOwnerTargets('rainbow-run-hub-gate', [
        this.createRaceGateInteraction(progress, false),
        this.createRaceGateInteraction(progress, true),
      ]);
    };
    if (!this.inClubhouse) {
      publishGate(save);
      bindSceneLifecycle(this.events).own(
        gameEventBus.on('SAVE_COMPLETED', () => {
          const progress = saveService.load();
          if (progress) publishGate(progress);
        }),
      );
    }

    this.cameras.main.setBounds(0, 0, map.width, map.height).setZoom(this.inClubhouse ? 1 : 0.8);
    if (!this.inClubhouse) {
      this.cameras.main.startFollow(this.player.sprite, true, 0.12, 0.12, 0, 275);
      this.cameras.main.setDeadzone(190, 105);
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.touchMovementPad?.destroy();
      this.touchMovementPad = null;
      this.inputController?.destroy();
      this.inputController = null;
      this.pointerInput = null;
      this.player = null;
      getSceneInteractionRegistry(this).clearOwner('rainbow-run-hub');
      getSceneInteractionRegistry(this).clearOwner('rainbow-run-hub-gate');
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

    const meadowExit = RAINBOW_RUN_HUB_LAYOUT.meadowExit.walkThroughPosition;
    if (
      !this.inClubhouse &&
      Math.abs(this.player.sprite.x - meadowExit.x) <= 105 &&
      this.player.sprite.y >= meadowExit.y
    ) {
      this.exitToMeadow();
      return;
    }

    if (this.inputController.justPressed('BACK')) {
      if (this.inClubhouse) this.leaveClubhouse();
      else this.exitToMeadow();
    }
  }

  private createInteractions(): readonly InteractionTarget[] {
    const presence = new CoreNpcPresenceService(getBrowserSaveService());
    return [
      {
        id: 'interaction:race-hub-exit',
        label: 'Rainbow Meadow',
        actionLabel: 'Return to Meadow',
        actionKind: 'enter',
        position: RAINBOW_RUN_HUB_LAYOUT.meadowExit.approach,
        interactionRadius: 108,
        priority: 25,
        result: { type: 'callback', activate: () => this.exitToMeadow() },
      },
      {
        id: 'interaction:race-hub-nova',
        label: 'Nova',
        actionLabel: 'Talk',
        actionKind: 'talk',
        position: RAINBOW_RUN_HUB_LAYOUT.nova,
        interactionRadius: 155,
        priority: 35,
        visible: () => presence.resolve(NOVA_CHARACTER_ID)?.area === 'rainbow-run-hub',
        result: { type: 'callback', activate: () => startNovaConversation(this) },
      },
      {
        id: 'interaction:race-hub-clubhouse',
        label: 'Rainbow Run Clubhouse',
        actionLabel: 'Enter Clubhouse',
        actionKind: 'enter',
        position: RAINBOW_RUN_HUB_LAYOUT.clubhouse.approach,
        interactionRadius: 110,
        priority: 20,
        result: { type: 'callback', activate: () => this.scene.restart({ clubhouse: true }) },
      },
      ...HUB_RACERS.map((racer) => this.createRacerInteraction(racer)),
    ] satisfies readonly InteractionTarget[];
  }

  private createRaceGateInteraction(save: SaveGame, tutorial: boolean): InteractionTarget {
    const canRace = tutorial
      ? getNovaFirstRacePhase(save.quests.byQuestId[NOVA_FIRST_RACE_QUEST_ID]) === 'ready-to-race'
      : isSunriseSprintUnlocked(save);
    return {
      id: tutorial ? 'interaction:race-hub-nova-start' : 'interaction:race-hub-start',
      label: tutorial ? 'Nova’s First Run' : 'Sunrise Sprint',
      actionLabel: canRace ? 'Start race' : 'Check unlock',
      actionKind: canRace ? 'start' : 'inspect',
      position: (tutorial ? RAINBOW_RUN_HUB_LAYOUT.tutorialGate : RAINBOW_RUN_HUB_LAYOUT.raceGate)
        .approach,
      interactionRadius: 145,
      priority: 30,
      result: { type: 'callback', activate: () => this.startRace(tutorial) },
    };
  }

  private startRace(tutorial: boolean): void {
    const saveService = getBrowserSaveService();
    const save = saveService.load() ?? saveService.createNewGame();
    const phase = getNovaFirstRacePhase(save.quests.byQuestId[NOVA_FIRST_RACE_QUEST_ID]);

    if (!tutorial && isSunriseSprintUnlocked(save)) {
      void launchRainbowRunRace(this, {
        courseId: SUNRISE_SPRINT_RACE_ID,
        returnScene: 'RainbowRunEntryScene',
        worldContext: {
          locationId: 'rainbow-run-hub',
          interactionId: 'interaction:race-hub-start',
        },
      });
      return;
    }

    if (tutorial && phase === 'ready-to-race') {
      this.scene.start('NovaTutorialRaceScene');
      return;
    }

    const hint =
      tutorial && isSunriseSprintUnlocked(save)
        ? 'You’ve finished Nova’s First Run. Try Sunrise Sprint at the gold gate.'
        : getNovaRaceClue(save);
    getWorldFeedbackPresenter(this).showGuidance(hint);
  }

  private createClubhouseInteractions(): readonly InteractionTarget[] {
    return [
      {
        id: 'interaction:race-hub-clubhouse-exit',
        label: 'Race plaza',
        actionLabel: 'Leave Clubhouse',
        actionKind: 'enter',
        position: RAINBOW_RUN_CLUBHOUSE.entrance,
        interactionRadius: 85,
        priority: 20,
        result: { type: 'callback', activate: () => this.leaveClubhouse() },
      },
      ...HUB_RACERS.map((racer) => this.createRacerInteraction(racer)),
    ];
  }

  private createRacerInteraction(person: (typeof HUB_RACERS)[number]): InteractionTarget {
    const { racer, body, mane, clubhousePosition, plazaPosition } = person;
    const area = this.inClubhouse ? 'clubhouse' : 'plaza';
    const position = this.inClubhouse ? clubhousePosition : plazaPosition;
    const name = racer.name.toLowerCase();
    const texture = `rainbow-run-racer:${name}`;
    if (!this.textures.exists(texture)) {
      createUnicornAppearanceTexture(this, texture, {
        ...DEFAULT_UNICORN_APPEARANCE,
        bodyColour: body,
        maneColour: mane,
        tailColour: mane,
        accessory: 'ribbon',
      });
    }
    const depth = worldDepthForY(position.y);
    this.add
      .sprite(position.x, position.y, texture)
      .setDisplaySize(121, 99)
      .setFlipX(racer.name === 'Breeze')
      .setDepth(depth)
      .setName(`rainbow-run-${area}:${name}`);
    createRaceNameTag(this, position.x, position.y - 51, racer.name, racer.tint, depth + 1);
    return {
      id: `interaction:race-hub-${area}:${racer.id}`,
      label: racer.name,
      actionLabel: 'Talk',
      actionKind: 'talk',
      position,
      interactionRadius: 127,
      priority: 25,
      result: {
        type: 'callback',
        activate: () => {
          if (this.inClubhouse) this.talkToRacer(person);
          else getWorldConversationPresenter().startShort(this, racer.id, racer.name, person.boast);
        },
      },
    };
  }

  private talkToRacer(person: (typeof HUB_RACERS)[number]): void {
    const saveService = getBrowserSaveService();
    const scorecard = getRainbowCupPoints(
      saveService.load() ?? saveService.createNewGame(),
      'meadow',
    );
    const rank = scorecard.standings.find(({ name }) => name === person.racer.name);
    const current =
      rank && scorecard.stageCount > 0
        ? `I have ${rank.points} points in this Meadow Cup, in place ${rank.rank}.`
        : person.strength;
    getWorldConversationPresenter().startChoice(
      this,
      person.racer.id,
      person.racer.name,
      'Ready to race? What would you like to know?',
      [
        { id: 'trail-tip', label: 'Racing tip', followUpMessage: person.tip },
        { id: 'racer-stats', label: 'Racer stats', followUpMessage: current },
      ],
    );
  }

  private leaveClubhouse(): void {
    this.scene.restart({ fromClubhouse: true });
  }

  private exitToMeadow(): void {
    const entrance = RAINBOW_MEADOW_MAP.hubFeatures.find(
      (feature) => feature.id === 'rainbow-run-entrance',
    );
    if (entrance) {
      setRainbowMeadowPlayerSpawn(entrance.approach);
    }
    saveLocationCheckpoint(getBrowserSaveService(), RAINBOW_MEADOW_LOCATION_ID);
    this.scene.start('RainbowMeadowScene');
  }

  private createNova(): void {
    if (
      new CoreNpcPresenceService(getBrowserSaveService()).resolve(NOVA_CHARACTER_ID)?.area !==
      'rainbow-run-hub'
    ) {
      return;
    }
    const { x, y } = RAINBOW_RUN_HUB_LAYOUT.nova;
    const depth = worldDepthForY(y + 56, 0.32);
    const nova = createNovaPresentationSprite(this, 'core-npc:nova:race-hub')
      .setPosition(x, y + 4)
      .setDepth(depth);
    const tag = createRaceNameTag(
      this,
      x,
      nova.y - nova.displayHeight * nova.originY + 3,
      'Nova',
      RAINBOW_RUN_NPC_RACERS[0].tint,
      depth + 1,
    );
    tag.label.setName('rainbow-run-plaza:nova-name');
    tag.plate.setName('rainbow-run-plaza:nova-tag');
  }

  private createCollisionMap(map: TraversalMapDefinition): Phaser.Physics.Arcade.StaticGroup {
    const group = this.physics.add.staticGroup();
    for (const collider of map.colliders) {
      const blocker = group.create(
        collider.x,
        collider.y,
        COLLISION_TEXTURE_KEY,
      ) as Phaser.Physics.Arcade.Image;
      blocker
        .setName(collider.id)
        .setDisplaySize(collider.width, collider.height)
        .setVisible(false)
        .refreshBody();
    }
    return group;
  }

  private ensureCollisionTexture(): void {
    if (this.textures.exists(COLLISION_TEXTURE_KEY)) {
      return;
    }
    const graphics = this.add.graphics();
    graphics.fillStyle(0xffffff, 1);
    graphics.fillRect(0, 0, 2, 2);
    graphics.generateTexture(COLLISION_TEXTURE_KEY, 2, 2);
    graphics.destroy();
  }
}
