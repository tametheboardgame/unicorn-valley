import { villagePicture } from './SunbeamStreet';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { villageScenery } from './VillageScenery';
import Phaser from 'phaser';
import { PEBBLE_FOUNTAIN_REPAIRED_FLAG } from '../../content/r4PebbleStory';
import {
  TANSY_BAKERY_MAP_CORNER_DISCOVERY_ID,
  TANSY_MAP_HUNT_ACTIVE_FLAG,
  TANSY_NOTICE_MAP_CORNER_DISCOVERY_ID,
  TANSY_SUNDIAL_MAP_CORNER_DISCOVERY_ID,
} from '../../content/r6VillageContent';
import { buildSunbeamNoticeBoard } from '../activities/SunbeamNoticeBoardModel';
import { VillageNoticeBoardScene } from '../activities/VillageNoticeBoardScene';
import { getBrowserAtmosphericTimeService } from '../atmosphere/AtmosphericTimeService';
import { DiscoveryService } from '../discovery/DiscoveryService';
import type { InteractionActionKind, InteractionTarget } from '../interaction/InteractionTarget';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { getBrowserSaveService } from '../save/browserSaveService';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { launchMiniGame } from '../minigames/MiniGameLauncher';
import { getWorldConversationPresenter } from '../dialogue/WorldConversationPresenter';
import { SAGE } from '../population/R6SupportingResidentContent';
import { residentLayers } from '../population/ResidentPresentation';
import { createSupportingResidentRoleSprite } from '../population/SupportingResidentArt';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import { getTansyMapGuidance } from '../story/SidequestGuidance';
import { SUNBEAM_VILLAGE_LAYOUT } from './SunbeamVillageLayout';
import { noticePins } from './SunbeamDetails';
import { worldDepthForY } from './WorldDepth';

interface VillageLifePoint {
  id: string;
  label: string;
  actionLabel: string;
  actionKind: InteractionActionKind;
  x: number;
  y: number;
  radius: number;
  createProp: (scene: Phaser.Scene) => Phaser.GameObjects.GameObject[];
}

interface VillageLifeRuntime {
  definition: VillageLifePoint;
  container: Phaser.GameObjects.Container;
}

interface VillageLifeState {
  scene: Phaser.Scene;
  points: VillageLifeRuntime[];
  coach: Phaser.GameObjects.Container;
}

const REGISTRY_OWNER = 'village-life';
const VILLAGE_POINTS: readonly VillageLifePoint[] = [
  {
    id: 'notice-board',
    label: 'Village notice board',
    actionLabel: 'Read',
    actionKind: 'inspect',
    x: SUNBEAM_VILLAGE_LAYOUT.villageLife.noticeBoard.x,
    y: SUNBEAM_VILLAGE_LAYOUT.villageLife.noticeBoard.y,
    radius: SUNBEAM_VILLAGE_LAYOUT.villageLife.noticeBoard.interactionRadius,
    createProp: (scene) => [villagePicture(scene, 'board', 0, 5), noticePins(scene)],
  },
  {
    id: 'sundial',
    label: 'Sunny little sundial',
    actionLabel: 'Inspect',
    actionKind: 'inspect',
    x: SUNBEAM_VILLAGE_LAYOUT.villageLife.sundial.x,
    y: SUNBEAM_VILLAGE_LAYOUT.villageLife.sundial.y,
    radius: SUNBEAM_VILLAGE_LAYOUT.villageLife.sundial.interactionRadius,
    createProp: (scene) => [villagePicture(scene, 'dial', 0, -5)],
  },
  {
    id: 'bench',
    label: 'Village bench',
    actionLabel: 'Sit',
    actionKind: 'interact',
    x: SUNBEAM_VILLAGE_LAYOUT.villageLife.bench.x,
    y: SUNBEAM_VILLAGE_LAYOUT.villageLife.bench.y,
    radius: SUNBEAM_VILLAGE_LAYOUT.villageLife.bench.interactionRadius,
    // H3.11.8C renders the grouped seating as part of the authored chess plaza.
    // Village Life keeps ownership of the familiar Sit interaction only.
    createProp: () => [],
  },
  {
    id: 'thread-window',
    label: 'Twinkle & Thread window',
    actionLabel: 'Look',
    actionKind: 'inspect',
    x: SUNBEAM_VILLAGE_LAYOUT.villageLife.threadWindow.x,
    y: SUNBEAM_VILLAGE_LAYOUT.villageLife.threadWindow.y,
    radius: SUNBEAM_VILLAGE_LAYOUT.villageLife.threadWindow.interactionRadius,
    // The display itself is now a child of the Twinkle & Thread facade. Village Life owns only
    // the nearby inspect target so it cannot drift away from the authored shop frontage again.
    createProp: () => [],
  },
  {
    id: 'fountain-splash',
    label: 'Sunbeam Fountain water',
    actionLabel: 'Splash',
    actionKind: 'interact',
    // Use the authored side pocket, separate from the primary Make a Wish anchor.
    x: SUNBEAM_VILLAGE_LAYOUT.villageLife.fountainSplash.x,
    y: SUNBEAM_VILLAGE_LAYOUT.villageLife.fountainSplash.y,
    radius: 118,
    // The fountain already communicates water visually. Keep only the interaction anchor instead
    // of adding a detached droplet marker on top of the plaza.
    createProp: () => [],
  },
];

export class VillageLifeWorldManager {
  private readonly saveService = getBrowserSaveService();
  private readonly discoveryService = new DiscoveryService(this.saveService);
  private readonly timeService = getBrowserAtmosphericTimeService(this.saveService);
  private state: VillageLifeState | null = null;
  private noticeBoardLaunchPending = false;

  public constructor(private readonly game: Phaser.Game) {
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
    this.game.events.once(Phaser.Core.Events.DESTROY, () => {
      this.game.events.off(Phaser.Core.Events.POST_STEP, this.update, this);
      this.destroyState();
    });
  }

  private update(): void {
    const scene = this.game.scene.getScene('SunbeamVillageScene');
    if (!scene?.scene.isActive()) {
      this.destroyState();
      return;
    }
    this.ensureState(scene);
  }

  private ensureState(scene: Phaser.Scene): VillageLifeState {
    if (this.state?.scene === scene) {
      return this.state;
    }
    this.destroyState();
    const position = SUNBEAM_VILLAGE_LAYOUT.chessPlaza.coach;
    const sprite = createSupportingResidentRoleSprite(scene, SAGE, 'monocle');
    const coach = scene.add
      .container(position.x, position.y, residentLayers(sprite, SAGE.name))
      .setName('sunbeam-chess-coach:resident:sage')
      .setDepth(worldDepthForY(position.y + 12, 0.15));
    const state: VillageLifeState = { scene, points: [], coach };
    for (const definition of VILLAGE_POINTS) {
      const container = villageScenery(
        scene,
        definition.x,
        definition.y,
        definition.createProp(scene),
        116,
      )
        .setName(`village-life:${definition.id}`)
        .setDepth(worldDepthForY(definition.y + 24, 0.3));
      state.points.push({ definition, container });
    }
    this.state = state;
    this.publishTargets(state);
    return state;
  }

  private publishTargets(state: VillageLifeState): void {
    const targets: InteractionTarget[] = state.points.map(({ definition, container }) => ({
      id: `interaction:village-life:${definition.id}`,
      label: definition.label,
      actionLabel: definition.actionLabel,
      actionKind: definition.actionKind,
      position: { x: definition.x, y: definition.y },
      interactionRadius: definition.radius,
      priority: 10,
      visible: () => container.active,
      result: {
        type: 'callback',
        activate: () => this.activate(state, definition),
      },
    }));
    const { table, coach } = SUNBEAM_VILLAGE_LAYOUT.chessPlaza;
    targets.push({
      id: 'interaction:resident:sage',
      label: SAGE.name,
      actionLabel: 'Talk',
      actionKind: 'talk',
      position: coach,
      approachPosition: coach.approach,
      directArea: { width: 140, height: 130, offsetY: -30 },
      interactionRadius: 120,
      priority: 26,
      visible: () => state.coach.active,
      result: {
        type: 'callback',
        activate: () =>
          getWorldConversationPresenter().startChoice(
            state.scene,
            SAGE.id,
            SAGE.name,
            SAGE.talk.lines[0],
            [
              { id: 'later', label: 'Maybe later' },
              { id: 'play', label: 'Let’s play chess' },
            ],
            {
              onChoice: (choice) => {
                if (choice === 'play' && state.scene.scene.isActive())
                  this.launchChess(state.scene);
              },
            },
          ),
      },
    });
    targets.push({
      id: 'interaction:activity:sunbeam-chess',
      label: 'Sunbeam chess table',
      actionLabel: 'Play chess',
      actionKind: 'start',
      position: { ...table.interaction },
      interactionRadius: table.interactionRadius,
      priority: 24,
      visible: () => state.scene.scene.isActive(),
      result: {
        type: 'callback',
        activate: () => this.launchChess(state.scene),
      },
    });

    getSceneInteractionRegistry(state.scene).replaceOwnerTargets(REGISTRY_OWNER, targets);
  }

  private launchChess(scene: Phaser.Scene): void {
    void launchMiniGame(scene, {
      gameId: MINI_GAME_IDS.sunbeamChess,
      source: 'world',
      worldContext: { interactionId: 'interaction:village:chess-plaza' },
    });
  }

  private launchNoticeBoard(
    scene: Phaser.Scene,
    options: { fountainRepaired: boolean; mapCornerFoundNow: boolean },
  ): void {
    if (this.noticeBoardLaunchPending) {
      return;
    }

    this.noticeBoardLaunchPending = true;
    try {
      if (!this.game.scene.keys.VillageNoticeBoardScene) {
        this.game.scene.add('VillageNoticeBoardScene', VillageNoticeBoardScene);
      }
      scene.scene.launch('VillageNoticeBoardScene', {
        returnScene: 'SunbeamVillageScene',
        notices: buildSunbeamNoticeBoard({
          timeState: this.timeService.getState(),
          fountainRepaired: options.fountainRepaired,
          mapCornerFoundNow: options.mapCornerFoundNow,
        }),
        initialNoticeId: options.mapCornerFoundNow ? 'map-corner' : undefined,
      });
      scene.scene.pause();
    } finally {
      this.noticeBoardLaunchPending = false;
    }
  }

  private activate(state: VillageLifeState, definition: VillageLifePoint): void {
    const save = this.saveService.load() ?? this.saveService.createNewGame();
    const hunting = save.world.flags[TANSY_MAP_HUNT_ACTIVE_FLAG] === true;
    const noticeFound = this.discoveryService.hasDiscovery(TANSY_NOTICE_MAP_CORNER_DISCOVERY_ID);
    const bakeryFound = this.discoveryService.hasDiscovery(TANSY_BAKERY_MAP_CORNER_DISCOVERY_ID);
    const sundialFound = this.discoveryService.hasDiscovery(TANSY_SUNDIAL_MAP_CORNER_DISCOVERY_ID);

    if (definition.id === 'notice-board') {
      const mapCornerFoundNow = hunting && !noticeFound;
      if (mapCornerFoundNow) {
        this.discoveryService.unlockDiscovery(TANSY_NOTICE_MAP_CORNER_DISCOVERY_ID);
      }
      this.launchNoticeBoard(state.scene, {
        fountainRepaired: save.world.flags[PEBBLE_FOUNTAIN_REPAIRED_FLAG] === true,
        mapCornerFoundNow,
      });
      return;
    }

    if (definition.id === 'sundial') {
      if (hunting && noticeFound && bakeryFound && !sundialFound) {
        this.discoveryService.unlockDiscovery(TANSY_SUNDIAL_MAP_CORNER_DISCOVERY_ID);
        this.showFeedback(
          state,
          definition,
          '🗺️ All three map corners found! Talk to Tansy to finish the map. She visits Rainbow Meadow in the evening.',
        );
        return;
      }
      if (hunting) {
        this.showFeedback(state, definition, getTansyMapGuidance(save));
        return;
      }
      const sundialMessage = {
        morning: '🌤️ The short morning shadow leans west. Sunbeam is only just getting busy.',
        afternoon:
          '☀️ The sundial shadow is tucked close to its marker. The square is bright and bustling.',
        sunset: '🌅 The long shadow reaches east as warm sunset light washes across the plaza.',
        night:
          '🌙 There is no useful shadow now. Tiny moonlit marks around the rim glimmer instead.',
      }[this.timeService.getState()];
      this.showFeedback(state, definition, sundialMessage);
      return;
    }

    if (definition.id === 'bench') {
      this.showFeedback(
        state,
        definition,
        '🪑 You sit for a moment. From here you can see the Bakery, the fountain and unicorns crossing the square.',
      );
      return;
    }
    if (definition.id === 'thread-window') {
      this.showFeedback(
        state,
        definition,
        '🎀 The window has a starter bow beside two empty stands labelled “More treasures appear as your adventures grow.”',
      );
      return;
    }

    const repaired = save.world.flags[PEBBLE_FOUNTAIN_REPAIRED_FLAG] === true;
    this.showFeedback(
      state,
      definition,
      repaired
        ? '✨ Chime! Pebble’s repaired fountain answers with a bright shimmer and a ring of rainbow sparkles.'
        : '💦 Splash! The quiet fountain sends three tiny rainbow fish-shaped sparkles into the air.',
    );
    const still = isReducedMotionEnabled(),
      count = repaired ? 6 : 3;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const x = definition.x + Math.cos(angle) * 86,
        y = definition.y + Math.sin(angle) * 52 - 30;
      const droplet = villagePicture(
        state.scene,
        repaired ? 'glint' : 'fish',
        still ? x : definition.x,
        still ? y : definition.y,
      )
        .setDepth(81)
        .setFlipX(x > definition.x);
      state.scene.tweens.add({
        targets: droplet,
        x,
        y,
        alpha: 0,
        duration: still ? 950 : 760,
        ease: 'Quad.Out',
        onComplete: () => droplet.destroy(),
      });
    }
  }

  private showFeedback(
    state: VillageLifeState,
    definition: VillageLifePoint,
    message: string,
  ): void {
    getWorldFeedbackPresenter(state.scene).showReaction(
      message,
      { x: definition.x, y: definition.y },
      3300,
    );
  }

  private destroyState(): void {
    if (!this.state) {
      return;
    }
    getSceneInteractionRegistry(this.state.scene).clearOwner(REGISTRY_OWNER);
    for (const runtime of this.state.points) {
      runtime.container.destroy(true);
    }
    this.state.coach.destroy(true);
    this.state = null;
  }
}

let browserVillageLifeWorldManager: VillageLifeWorldManager | null = null;

export function getVillageLifeWorldManager(game: Phaser.Game): VillageLifeWorldManager {
  browserVillageLifeWorldManager ??= new VillageLifeWorldManager(game);
  return browserVillageLifeWorldManager;
}
