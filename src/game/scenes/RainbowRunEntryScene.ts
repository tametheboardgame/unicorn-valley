import Phaser from 'phaser';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import { NOVA_FIRST_RACE_QUEST_ID } from '../../content/r3Quests';
import { SUNRISE_SPRINT_RACE_ID } from '../../content/r3RaceIds';
import { getWorldConversationPresenter } from '../dialogue/WorldConversationPresenter';
import { gameEventBus } from '../events/GameEventBus';
import { InputController } from '../input/InputController';
import { KeyboardInputAdapter } from '../input/KeyboardInputAdapter';
import { PointerTouchInputAdapter } from '../input/PointerTouchInputAdapter';
import { shouldShowTouchMovementPad, TouchMovementPad } from '../input/TouchMovementPad';
import { isInteractionModalActive } from '../interaction/InteractionModalState';
import { createWalkThroughDoorTarget } from '../interaction/createWalkThroughDoorTarget';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { PlayerEntity } from '../player/PlayerEntity';
import { followExplorationPlayer } from '../world/ExplorationCamera';
import { DEFAULT_PLAYER_SPEED, resolvePlayerMovement } from '../player/PlayerMovement';
import { parseUnicornAppearance } from '../player/UnicornAppearance';
import { createUnicornAppearanceTexture } from '../player/UnicornAppearanceRenderer';
import { chooseTalkLine } from '../population/AmbientResidentRoutine';
import { R6_RACE_HUB_RESIDENTS } from '../population/R6RaceHubResidents';
import { createSupportingResidentSprite } from '../population/SupportingResidentArt';
import { createRaceNameTag } from '../racing/RaceInterface';
import { launchRainbowRunRace } from '../racing/RaceMiniGameAdapter';
import { getNovaRaceClue, isSunriseSprintUnlocked } from '../racing/RaceProgression';
import { getRainbowCupPoints } from '../racing/RainbowCupPoints';
import { getBrowserSaveService } from '../save/browserSaveService';
import { saveLocationCheckpoint } from '../save/saveLocationCheckpoint';
import type { SaveGame } from '../save/saveSchema';
import { commitNovaRaceHub, getNovaFirstRacePhase } from '../story/NovaFirstRaceStory';
import { NOVA_STORY_COPY } from '../story/NovaStoryCopy';
import { startNovaConversation } from '../story/WorldStoryConversations';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import { createNovaPresentationSprite, NOVA_RACE_TINT } from '../visual/NovaPresentation';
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
// The wider plaza view keeps the four gates in frame. Draw the cast at world scale.
const PLAZA_ZOOM = 0.8;
const PLAZA_CHARACTER_SCALE = 1 / PLAZA_ZOOM;

interface HubEntry {
  clubhouse?: boolean;
  fromClubhouse?: boolean;
}

const HUB_HOSTS = {
  plaza: {
    resident: R6_RACE_HUB_RESIDENTS.rainbow.plaza,
    position: RAINBOW_RUN_HUB_LAYOUT.host,
    tint: 0xf0d47f,
    tip: 'At Sunrise Sprint, jump a little before you reach a log.',
  },
  clubhouse: {
    resident: R6_RACE_HUB_RESIDENTS.rainbow.clubhouse,
    position: RAINBOW_RUN_CLUBHOUSE.host,
    tint: 0xf1a6c4,
    tip: 'Try both Meadow races. Every finish gets you closer to the Crystal Cup.',
  },
} as const;

type HubHostArea = keyof typeof HUB_HOSTS;

export class RainbowRunEntryScene extends Phaser.Scene {
  private inClubhouse = false;
  private hostTalkCount = 0;
  private inputController: InputController | null = null;
  private pointerInput: PointerTouchInputAdapter | null = null;
  private touchMovementPad: TouchMovementPad | null = null;
  private player: PlayerEntity | null = null;
  private collisionGroup: Phaser.Physics.Arcade.StaticGroup | null = null;

  public constructor() {
    super('RainbowRunEntryScene');
  }

  public preload(): void {
    preloadPaintedUnicornArt(this);
  }

  public create(entry: HubEntry = {}): void {
    this.inClubhouse = entry.clubhouse === true;
    this.hostTalkCount = 0;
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
    this.player = new PlayerEntity(this, spawn.x, spawn.y, PLAYER_TEXTURE_KEY, map);
    this.player.setDisplaySize(112, 92, this.inClubhouse ? 1 : PLAZA_CHARACTER_SCALE);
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

    this.cameras.main
      .setBounds(0, 0, map.width, map.height)
      .setZoom(this.inClubhouse ? 1 : PLAZA_ZOOM);
    if (!this.inClubhouse) {
      followExplorationPlayer(this, this.player.sprite);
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

    if (this.inputController.justPressed('BACK')) {
      if (this.inClubhouse) this.leaveClubhouse();
      else this.exitToMeadow();
    }
  }

  private createInteractions(): readonly InteractionTarget[] {
    const presence = new CoreNpcPresenceService(getBrowserSaveService());
    return [
      createWalkThroughDoorTarget(
        {
          id: 'interaction:race-hub-exit',
          doorDirection: 'down',
          label: 'Rainbow Meadow',
          actionLabel: 'Return to Meadow',
          position: RAINBOW_RUN_HUB_LAYOUT.meadowExit.walkThroughPosition,
          // Include the actual threshold, not merely the arch pixels below it.
          directArea: { width: 220, height: 200, offsetY: 80 },
          priority: 25,
          result: { type: 'callback', activate: () => this.exitToMeadow() },
        },
        70,
      ),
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
      createWalkThroughDoorTarget({
        id: 'interaction:race-hub-clubhouse',
        label: 'Rainbow Run Clubhouse',
        actionLabel: 'Enter Clubhouse',
        position: RAINBOW_RUN_HUB_LAYOUT.clubhouse.walkThrough,
        directArea: { width: 180, height: 230, offsetY: -90 },
        priority: 20,
        result: { type: 'callback', activate: () => this.scene.restart({ clubhouse: true }) },
      }),
      this.createHostInteraction('plaza'),
    ] satisfies readonly InteractionTarget[];
  }

  private createRaceGateInteraction(save: SaveGame, tutorial: boolean): InteractionTarget {
    const canRace = tutorial ? this.canStartTutorial(save) : isSunriseSprintUnlocked(save);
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

    if (tutorial && this.canStartTutorial(save)) {
      commitNovaRaceHub(saveService);
      this.scene.start('NovaTutorialRaceScene');
      return;
    }

    const hint =
      tutorial && isSunriseSprintUnlocked(save)
        ? 'You’ve finished Nova’s First Run. Try Sunrise Sprint at the gold gate.'
        : getNovaRaceClue(save);
    getWorldFeedbackPresenter(this).showGuidance(hint);
  }

  private canStartTutorial(save: SaveGame): boolean {
    return (
      !isSunriseSprintUnlocked(save) &&
      getNovaFirstRacePhase(save.quests.byQuestId[NOVA_FIRST_RACE_QUEST_ID]) === 'ready-to-race' &&
      new CoreNpcPresenceService(getBrowserSaveService()).resolve(NOVA_CHARACTER_ID)?.area ===
        'rainbow-run-hub'
    );
  }

  private createClubhouseInteractions(): readonly InteractionTarget[] {
    return [
      createWalkThroughDoorTarget({
        id: 'interaction:race-hub-clubhouse-exit',
        doorDirection: 'down',
        label: 'Race plaza',
        actionLabel: 'Leave Clubhouse',
        position: RAINBOW_RUN_CLUBHOUSE.entrance,
        directArea: { width: 180, height: 90 },
        priority: 20,
        result: { type: 'callback', activate: () => this.leaveClubhouse() },
      }),
      this.createHostInteraction('clubhouse'),
    ];
  }

  private createHostInteraction(area: HubHostArea): InteractionTarget {
    const host = HUB_HOSTS[area];
    const { resident, position, tint } = host;
    const depth = worldDepthForY(position.y);
    const sprite = createSupportingResidentSprite(this, resident)
      .setPosition(position.x, position.y)
      .setFlipX(area === 'clubhouse')
      .setDepth(depth)
      .setName(`rainbow-run-${area}:${resident.name.toLowerCase()}`);
    this.presentRacerAtWorldScale(
      sprite,
      resident.name,
      tint,
      area === 'plaza' ? PLAZA_CHARACTER_SCALE : 1,
    );
    return {
      id: `interaction:race-hub-${area}:${resident.id}`,
      label: resident.name,
      actionLabel: 'Talk',
      actionKind: 'talk',
      position,
      interactionRadius: 127,
      priority: 25,
      result: { type: 'callback', activate: () => this.talkToHost(host) },
    };
  }

  private talkToHost(host: (typeof HUB_HOSTS)[HubHostArea]): void {
    const saveService = getBrowserSaveService();
    const save = saveService.load() ?? saveService.createNewGame();
    const novaArea = new CoreNpcPresenceService(saveService).resolve(NOVA_CHARACTER_ID)?.area;
    if (novaArea === 'picnic-hill' || novaArea === 'moonflower-cottage') {
      getWorldConversationPresenter().startShort(
        this,
        host.resident.id,
        host.resident.name,
        novaArea === 'picnic-hill'
          ? NOVA_STORY_COPY.picnicHostHint
          : NOVA_STORY_COPY.cottageHostHint,
      );
      return;
    }
    const scorecard = getRainbowCupPoints(save, 'meadow');
    const [first, second] = scorecard.standings;
    let current = 'The Cup standings will start once you finish your first event.';
    if (first && scorecard.stageCount > 0) {
      if (first.rank === second?.rank) {
        current = 'It’s a tie at the top! The Cup board has everyone’s points.';
      } else {
        current =
          first.name === 'You'
            ? `You lead the Meadow Cup with ${first.points} points!`
            : `${first.name} leads the Meadow Cup with ${first.points} points.`;
      }
    }
    getWorldConversationPresenter().startChoice(
      this,
      host.resident.id,
      host.resident.name,
      chooseTalkLine(host.resident.talk.lines, this.hostTalkCount++),
      [
        { id: 'trail-tip', label: 'Racing tip', followUpMessage: host.tip },
        { id: 'cup-standings', label: 'Cup standings', followUpMessage: current },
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
    const tag = this.presentRacerAtWorldScale(nova, 'Nova', NOVA_RACE_TINT, PLAZA_CHARACTER_SCALE);
    tag.label.setName('rainbow-run-plaza:nova-name');
    tag.plate.setName('rainbow-run-plaza:nova-tag');
  }

  private presentRacerAtWorldScale(
    sprite: Phaser.GameObjects.Sprite,
    name: string,
    tint: number,
    scale: number,
  ): ReturnType<typeof createRaceNameTag> {
    sprite.setScale(sprite.scaleX * scale, sprite.scaleY * scale);
    const tag = createRaceNameTag(
      this,
      sprite.x,
      sprite.y - sprite.displayHeight * sprite.originY,
      name,
      tint,
      sprite.depth + 1,
    );
    tag.label.setScale(scale);
    tag.plate.setScale(scale);
    return tag;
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
