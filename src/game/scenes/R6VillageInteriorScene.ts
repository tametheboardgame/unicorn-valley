import { preloadSalon } from '../world/SalonArt';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import {
  shopIllustration,
  shopCard,
  fittingPortrait,
  shopHeading,
  paintShop,
  preloadShopArt,
  frameShop,
} from '../world/SunbeamShopArt';
import { createHomeVisit } from './SunbeamHomeVisit';
import { isHome } from '../world/SunbeamHomeArt';
import { EXPLORATION_LOCATION_TITLE_DATA } from '../ui/ExplorationShellConfig';
import { preloadHornsmith } from '../world/UnicornServiceArt';
import { createServiceRoom } from './UnicornServiceRoom';
import { formatShimmers } from '../economy/formatShimmers';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import Phaser from 'phaser';
import type { ItemId, QuestId } from '../../content/contentTypes';
import {
  MAPLE_CAKE_QUEST_ID,
  MAPLE_REPEAT_BAKE_COST,
  TANSY_BAKERY_MAP_CORNER_DISCOVERY_ID,
  TANSY_MAP_HUNT_ACTIVE_FLAG,
  TANSY_NOTICE_MAP_CORNER_DISCOVERY_ID,
  BAKERY_SECTIONS,
  type BakerySectionId,
} from '../../content/r6VillageContent';
import { getBrowserAtmosphericTimeService } from '../atmosphere/AtmosphericTimeService';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { DiscoveryService } from '../discovery/DiscoveryService';
import { StoryHouseService } from '../discovery/StoryHouseService';
import { bakeryOffers, type BakeryOffers, type BakeryQuote } from '../economy/BakeryResale';
import { BakeryService } from '../economy/BakeryService';
import { ShopPurchaseTapGuard } from '../economy/ShopPurchaseTapGuard';
import { ShopService } from '../economy/ShopService';
import { TwinkleWardrobeService } from '../economy/TwinkleWardrobeService';
import { ShimmerEconomyService } from '../economy/ShimmerEconomyService';
import { setInteractionModalActive } from '../interaction/InteractionModalState';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { R6_SUPPORTING_RESIDENTS } from '../population/R6SupportingResidentContent';
import { resolveSupportingResidentDisplaySize } from '../population/SupportingResidentArt';
import type {
  SupportingResidentDefinition,
  SupportingResidentId,
} from '../population/AmbientPopulationTypes';
import { getVillageInteriorOccupancyService } from '../population/VillageInteriorOccupancy';
import { getBrowserQuestEngine } from '../quests/browserQuestEngine';
import { getQuestStepId } from '../quests/QuestEngine';
import { getBrowserSaveService } from '../save/browserSaveService';
import { getTansyMapGuidance } from '../story/SidequestGuidance';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { launchMiniGame } from '../minigames/MiniGameLauncher';
import { getWorldConversationPresenter } from '../dialogue/WorldConversationPresenter';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import { UI_COLOURS, UI_FONT } from '../ui/uiTheme';
import {
  getVillageInteriorAnchor,
  getVillageInteriorMap,
  isVillageInteriorId,
  VILLAGE_INTERIOR_SCENE_DATA_KEY,
  type VillageInteriorDefinition,
  type VillageInteriorId,
} from '../world/VillageInteriorMap';
import { worldDepthForY } from '../world/WorldDepth';
import { WalkableInteriorRuntime } from './WalkableInteriorRuntime';
import { createVillageInteriorResidentPresentation } from './VillageInteriorResidentPresentation';

interface VillageInteriorSceneData {
  service?: 'salon' | 'hornsmith';
  interiorId?: VillageInteriorId;
  previewSale?: boolean;
  returnScene?: string;
}

interface InteriorPresentationDefinition {
  title: string;
  subtitle: string;
  icon: string;
  wallColour: number;
  floorColour: number;
  accentColour: number;
}

interface StoryReaderHandle {
  mount(): void;
  destroy(): void;
}

const INTERIOR_INTERACTION_OWNER = 'village-interior';

const PRESENTATION = {
  library: {
    title: 'Story House',
    subtitle: 'Maps, clue cards and little stories from places you have really found.',
    icon: '📚',
    wallColour: 0xd9edff,
    floorColour: 0x8eb5c8,
    accentColour: 0x648fac,
  },
};

function supportingResident(id: SupportingResidentId): SupportingResidentDefinition {
  const resident = R6_SUPPORTING_RESIDENTS.find((candidate) => candidate.id === id);
  if (!resident) {
    throw new Error(`Village interior requires supporting resident ${id}`);
  }
  return resident;
}

function questIsAt(questId: QuestId, stepIndex: number): boolean {
  const progress = getBrowserQuestEngine().getProgress(questId);
  return (
    progress.status === 'active' && progress.currentStepId === getQuestStepId(questId, stepIndex)
  );
}

export class VillageInteriorScene extends Phaser.Scene {
  private interiorId: VillageInteriorId = 'accessory-shop';
  private returnScene = 'SunbeamVillageScene';
  private closing = false;
  private homeVisit: ReturnType<typeof createHomeVisit> | null = null;
  private runtime: WalkableInteriorRuntime | null = null;
  private balanceText: Phaser.GameObjects.Text | null = null;
  private occupant: Phaser.GameObjects.Container | null = null;
  private occupantResidentId: SupportingResidentId | null = null;
  private readonly timeService = getBrowserAtmosphericTimeService(getBrowserSaveService());
  private timeUnsubscribe: (() => void) | null = null;
  private overlay: Phaser.GameObjects.Container | null = null;
  private readonly purchaseGuard = new ShopPurchaseTapGuard();
  private storyCardCursor = 0;
  private bakerySection: BakerySectionId = 'pastries';
  private bakeryShopFeedback = '';
  private threadShopSection: 'accessories' | 'decorations' = 'accessories';
  private threadShopFeedback = '';
  private threadWardrobeFeedback = '';
  private storyReader: StoryReaderHandle | null = null;
  private storyReaderRequest = 0;
  private storyReaderLockActive = false;

  public constructor() {
    super('VillageInteriorScene');
  }

  public init(data: VillageInteriorSceneData = {}): void {
    this.interiorId = isVillageInteriorId(data.interiorId) ? data.interiorId : 'accessory-shop';
  }

  public preload(): void {
    const data = this.sys.settings.data as VillageInteriorSceneData;
    if (data?.service === 'salon') preloadSalon(this);
    if (!data?.service && (this.interiorId === 'bakery' || this.interiorId === 'accessory-shop'))
      preloadShopArt(this);
    preloadPaintedUnicornArt(this);
    preloadHornsmith(this);
  }

  public create(data: VillageInteriorSceneData = {}): void {
    if (data.service) {
      this.sys.settings.data = {};
      this.data.set(VILLAGE_INTERIOR_SCENE_DATA_KEY, data.service);
      this.runtime = createServiceRoom(this, data.service);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.runtime?.destroy();
        this.runtime = null;
      });
      return;
    }
    this.returnScene = data.returnScene ?? 'SunbeamVillageScene';
    this.closing = false;
    this.storyCardCursor = 0;
    this.bakerySection = 'pastries';
    this.bakeryShopFeedback = '';
    this.threadShopSection = 'accessories';
    this.threadShopFeedback = '';
    this.threadWardrobeFeedback = '';
    this.purchaseGuard.reset();
    this.data.set(VILLAGE_INTERIOR_SCENE_DATA_KEY, this.interiorId);

    const map = getVillageInteriorMap(this.interiorId);
    getVillageInteriorOccupancyService().enter(this.interiorId);
    if (isHome(this.interiorId)) {
      this.data.set(EXPLORATION_LOCATION_TITLE_DATA, map.title);
      this.homeVisit = createHomeVisit(this, this.interiorId);
    } else if (this.interiorId === 'library') this.createEnvironment(map, PRESENTATION.library);
    else paintShop(this, map);

    const shop =
      this.interiorId === 'bakery' || this.interiorId === 'accessory-shop' ? this.interiorId : null;
    if (shop) this.renderInteriorOccupant();
    // A straight route from the ribbon rack to the desk crosses Velvet.
    // Reserve personal space only while a stationary shopkeeper is present.
    // ResidentCollisionManager still handles contact and manual movement.
    const shopkeeper = shop ? this.occupant : null;
    this.runtime = new WalkableInteriorRuntime(this, {
      playerTextureKey: `player-unicorn-village-interior:${this.interiorId}`,
      map: shopkeeper
        ? {
            ...map,
            clickObstacles: [
              { id: 'shopkeeper', x: shopkeeper.x, y: shopkeeper.y, width: 116, height: 116 },
            ],
          }
        : map,
      colliderNamePrefix: `village-interior-collider:${this.interiorId}`,
      onBack: () => this.leaveInterior(),
      playerPresentationScale: this.interiorId === 'library' ? 1 : 1.18,
    });
    this.runtime.create();
    if (this.interiorId !== 'library' && shop !== 'accessory-shop')
      this.cameras.main.setBounds(0, 0, map.width, map.roomShell.bottom + 36);
    if (this.interiorId === 'sunpetal-cottage') {
      // Frame the nook and seed shelf together. Following every step to the
      // planters put Sunpetal behind the movement pad on the far left.
      // Keep vertical tracking and let the player pan to either side wall.
      this.cameras.main.setDeadzone(840, 0).centerOnX(GAME_WIDTH / 2 + 54);
    }
    if (shop) frameShop(this, shop, shopkeeper);
    else this.renderInteriorOccupant();
    this.registerInteractions();
    this.timeUnsubscribe?.();
    this.timeUnsubscribe = this.timeService.subscribe(() => this.refreshInteriorOccupancy());
    this.input.keyboard?.on('keydown-ESC', this.handleEscape, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.shutdownInterior());
    if (data.previewSale && this.interiorId === 'bakery') this.openBakeryCounter('sell');
  }

  public update(time: number): void {
    this.runtime?.update(time);
  }

  private createEnvironment(
    map: VillageInteriorDefinition,
    definition: InteriorPresentationDefinition,
  ): void {
    const shell = map.roomShell;
    const centreX = (shell.left + shell.right) / 2;
    const roomWidth = shell.right - shell.left;
    const _roomHeight = shell.bottom - shell.top;

    const outsideColour = 0x5b4662;
    this.cameras.main.setBackgroundColor('#5d4964');
    this.add
      .rectangle(map.width / 2, map.height / 2, map.width, map.height, outsideColour, 1)
      .setName(`village-interior:${this.interiorId}:outside`)
      .setDepth(0);
    this.add
      .rectangle(
        centreX,
        (shell.top + shell.backWallBottom) / 2,
        roomWidth,
        shell.backWallBottom - shell.top,
        definition.wallColour,
        1,
      )
      .setName(`village-interior:${this.interiorId}:back-wall`)
      .setDepth(2);
    this.add
      .rectangle(
        centreX,
        (shell.backWallBottom + shell.bottom) / 2,
        roomWidth,
        shell.bottom - shell.backWallBottom,
        definition.floorColour,
        1,
      )
      .setName(`village-interior:${this.interiorId}:floor`)
      .setDepth(3);
    const roomOutline = this.add
      .graphics()
      .setName(`village-interior:${this.interiorId}:room-shell`)
      .setDepth(4);
    const doorwayHalfWidth = (shell.doorWidth + 54) / 2;
    roomOutline.lineStyle(10, definition.accentColour, 0.95);
    roomOutline.lineBetween(shell.left, shell.top, shell.right, shell.top);
    roomOutline.lineBetween(shell.left, shell.top, shell.left, shell.bottom);
    roomOutline.lineBetween(shell.right, shell.top, shell.right, shell.bottom);
    roomOutline.lineBetween(shell.left, shell.bottom, centreX - doorwayHalfWidth, shell.bottom);
    roomOutline.lineBetween(centreX + doorwayHalfWidth, shell.bottom, shell.right, shell.bottom);

    this.createWindow(390, 225, definition.accentColour);
    this.createWindow(1110, 225, definition.accentColour);
    this.createDoorway(map, definition.accentColour);

    this.createStoryHouseSet();
  }

  private createWindow(x: number, y: number, accent: number): void {
    this.add.rectangle(x, y, 210, 132, 0xbce9f4, 1).setStrokeStyle(8, accent, 0.82).setDepth(5);
    this.add.rectangle(x, y, 9, 120, 0xffffff, 0.62).setDepth(6);
    this.add.rectangle(x, y, 198, 9, 0xffffff, 0.62).setDepth(6);
    this.add.circle(x - 52, y - 34, 20, 0xffef9d, 0.82).setDepth(5.5);
  }

  private createDoorway(map: VillageInteriorDefinition, accent: number): void {
    const exit = map.anchors.exit;
    const shell = map.roomShell;
    const openingWidth = shell.doorWidth + 54;
    const outsideColour = 0x5b4662;
    const frameColour = accent;

    this.add
      .rectangle(exit.position.x, shell.bottom + 7, openingWidth, 34, outsideColour, 1)
      .setName(`village-interior:${this.interiorId}:exit-gap`)
      .setDepth(6);
    this.add
      .ellipse(exit.position.x, shell.bottom + 24, shell.doorWidth + 16, 44, 0xbce9f4, 0.2)
      .setDepth(4);

    const frame = this.add
      .graphics()
      .setName(`village-interior:${this.interiorId}:exit-frame`)
      .setDepth(worldDepthForY(shell.bottom + 28, 0.14));
    frame.fillStyle(frameColour, 0.94);
    frame.fillRoundedRect(exit.position.x - openingWidth / 2 - 12, shell.bottom - 31, 20, 46, 8);
    frame.fillRoundedRect(exit.position.x + openingWidth / 2 - 8, shell.bottom - 31, 20, 46, 8);
    frame.fillStyle(0xffe9dc, 0.76);
    frame.fillRoundedRect(
      exit.position.x - shell.doorWidth / 2 + 8,
      shell.bottom - 13,
      shell.doorWidth - 16,
      6,
      3,
    );
  }

  private createStoryHouseSet(): void {
    const desk = getVillageInteriorAnchor('library', 'counter');
    const storyTable = getVillageInteriorAnchor('library', 'primary-feature');
    const clueCabinet = getVillageInteriorAnchor('library', 'secondary-feature');

    // Story House uses warm timber, blue shelves and pools of lamplight rather than another shop floor.
    for (let y = 390; y <= 930; y += 76) {
      this.add.rectangle(750, y, 1260, 2, 0x6d8796, 0.22).setDepth(3.1);
    }
    this.add.rectangle(750, 350, 1260, 18, 0x6f91a5, 0.86).setDepth(4.65);
    this.add.rectangle(750, 360, 1260, 4, 0xf4dfb8, 0.72).setDepth(4.7);

    const rug = this.add.graphics().setName('village-interior:library:story-rug');
    rug.fillStyle(0x7b678f, 0.18);
    rug.fillEllipse(storyTable.position.x, storyTable.position.y + 35, 520, 350);
    rug.fillStyle(0xe7d9b8, 0.94);
    rug.lineStyle(5, 0x9f7e75, 0.72);
    rug.fillEllipse(storyTable.position.x, storyTable.position.y + 22, 475, 315);
    rug.strokeEllipse(storyTable.position.x, storyTable.position.y + 22, 475, 315);
    rug.lineStyle(3, 0x6e8ca2, 0.5);
    rug.strokeEllipse(storyTable.position.x, storyTable.position.y + 22, 415, 260);
    rug.setDepth(3.2);

    // One continuous wall of books. The named passage section is visually ordinary for now,
    // but can later slide/disappear without rebuilding the rest of the library.
    this.createStoryBookcase(285, 390, 310, 220, 'village-interior:library:bookcase', 0);
    this.createStoryBookcase(595, 390, 310, 220, 'village-interior:library:bookcase', 1);
    this.createStoryBookcase(
      905,
      390,
      310,
      220,
      'village-interior:library:secret-passage-bookcase',
      2,
    );
    this.createStoryBookcase(1215, 390, 310, 220, 'village-interior:library:bookcase', 3);

    this.createStoryDesk(desk.position.x, desk.position.y);
    this.createStoryClueCabinet(clueCabinet.position.x, clueCabinet.position.y);
    this.createStoryTable(storyTable.position.x, storyTable.position.y);

    // The right side remains the cosy story corner; the armchair now balances the clue cabinet on the left.
    this.createStoryCushion(955, 825, 0xd9a4b7);
    this.createStoryCushion(1245, 645, 0x9bbbc9);
    this.createStoryCushion(985, 605, 0xd9c58f);
    this.createStoryCushion(1260, 735, 0xb5a4cf);

    this.createStoryReadingChair(390, 825);
  }

  private createStoryBookcase(
    x: number,
    y: number,
    width: number,
    height: number,
    name = 'village-interior:library:bookcase',
    variant = 0,
  ): void {
    const shelf = this.add.graphics().setName(name);
    shelf.fillStyle(0x52758a, 1);
    shelf.lineStyle(5, 0x3c586c, 0.92);
    shelf.fillRoundedRect(x - width / 2, y - height / 2, width, height, 22);
    shelf.strokeRoundedRect(x - width / 2, y - height / 2, width, height, 22);
    shelf.fillStyle(0xe6d4b1, 0.95);
    shelf.fillRoundedRect(x - width / 2 + 13, y - height / 2 + 16, width - 26, height - 32, 12);

    const palettes = [
      [0xc85772, 0x527fbd, 0xd1a43e, 0x5c956c, 0x8c68ad, 0xd77b4f, 0x4b9b9e],
      [0xe58b53, 0x5f80c7, 0x9d66b7, 0x62a970, 0xd4bb4f, 0xc65d84, 0x6a9fb1],
      [0xff4fa0, 0x754cff, 0x00bfa6, 0xffa51f, 0xe752ff, 0x3bc95b, 0xff5252, 0x19a7ff],
      [0x4e8db7, 0xd0617b, 0x7f68b4, 0xe0a64d, 0x4ea178, 0xcf7448, 0x6f8fc9],
    ] as const;
    const colours = palettes[variant % palettes.length] ?? palettes[0];

    for (let row = 0; row < 3; row += 1) {
      const shelfY = y - 63 + row * 61;
      shelf.fillStyle(0x48677a, 1);
      shelf.fillRoundedRect(x - width / 2 + 18, shelfY + 26, width - 36, 9, 4);

      const rightEdge = x + width / 2 - 25;
      let cursorX = x - width / 2 + 24;
      let book = 0;

      while (cursorX < rightEdge - 10) {
        const requestedWidth = 13 + ((book * 3 + row + variant * 2) % 5) * 3;
        const bookWidth = Math.min(requestedWidth, rightEdge - cursorX);
        const bookHeight = 29 + ((book * 7 + row * 5 + variant * 11) % 24);
        const lean = (book + row + variant) % 5 === 0 ? 3 : 0;
        const colourIndex = (book * 3 + row * 2 + variant) % colours.length;

        shelf.fillStyle(colours[colourIndex] ?? 0x9279a9, 1);
        shelf.fillRoundedRect(cursorX, shelfY + 23 - bookHeight + lean, bookWidth, bookHeight, 3);
        shelf.fillStyle(0xffffff, variant === 2 ? 0.3 : 0.22);
        shelf.fillRect(
          cursorX + 3,
          shelfY + 26 - bookHeight + lean,
          Math.min(3, Math.max(1, bookWidth - 5)),
          Math.max(8, bookHeight - 7),
        );

        cursorX += bookWidth + 2 + ((book + row + variant) % 2);
        book += 1;
      }
    }
    shelf.setDepth(worldDepthForY(y + height / 2, 0.18));
  }

  private createStoryDesk(x: number, y: number): void {
    const desk = this.add.graphics().setName('village-interior:library:storykeeper-desk');
    desk.fillStyle(0x8b6a61, 1);
    desk.lineStyle(5, 0x694d49, 0.9);
    desk.fillRoundedRect(x - 150, y - 24, 300, 96, 18);
    desk.strokeRoundedRect(x - 150, y - 24, 300, 96, 18);
    desk.fillStyle(0xe8cfaa, 1);
    desk.fillRoundedRect(x - 138, y - 12, 276, 24, 10);
    desk.fillStyle(0x765750, 0.9);
    desk.fillRoundedRect(x - 120, y + 22, 88, 34, 8);
    desk.fillRoundedRect(x + 30, y + 22, 88, 34, 8);

    // Open ledger and bookmark tray keep this a librarian's work desk rather than a shop counter.
    desk.fillStyle(0xfff6dc, 1);
    desk.lineStyle(2, 0xb9a37e, 0.8);
    desk.fillRoundedRect(x - 52, y - 41, 48, 34, 5);
    desk.strokeRoundedRect(x - 52, y - 41, 48, 34, 5);
    desk.fillRoundedRect(x - 2, y - 41, 48, 34, 5);
    desk.strokeRoundedRect(x - 2, y - 41, 48, 34, 5);
    desk.lineStyle(2, 0x8d7898, 0.8);
    desk.lineBetween(x - 43, y - 30, x - 12, y - 30);
    desk.lineBetween(x + 7, y - 30, x + 38, y - 30);

    desk.fillStyle(0xc9879f, 1);
    desk.fillRoundedRect(x + 72, y - 38, 15, 31, 4);
    desk.fillStyle(0x6f91b3, 1);
    desk.fillRoundedRect(x + 91, y - 32, 14, 25, 4);
    desk.fillStyle(0xd6b665, 1);
    desk.fillRoundedRect(x + 109, y - 28, 13, 21, 4);
    desk.setDepth(worldDepthForY(y + 74, 0.28));
  }

  private createStoryClueCabinet(x: number, y: number): void {
    const cabinet = this.add.graphics().setName('village-interior:library:clue-cabinet');
    cabinet.fillStyle(0x627f91, 1);
    cabinet.lineStyle(5, 0x466171, 0.9);
    cabinet.fillRoundedRect(x - 65, y - 110, 130, 220, 20);
    cabinet.strokeRoundedRect(x - 65, y - 110, 130, 220, 20);
    for (let row = 0; row < 4; row += 1) {
      const drawerY = y - 78 + row * 45;
      cabinet.fillStyle(0xe5d1a9, 1);
      cabinet.fillRoundedRect(x - 47, drawerY, 94, 34, 8);
      cabinet.lineStyle(2, 0xa68d6d, 0.72);
      cabinet.strokeRoundedRect(x - 47, drawerY, 94, 34, 8);
      cabinet.fillStyle(0x8b6a61, 1);
      cabinet.fillRoundedRect(x - 12, drawerY + 12, 24, 7, 3);
    }
    cabinet.setDepth(worldDepthForY(y + 112, 0.2));
  }

  private createStoryTable(x: number, y: number): void {
    const table = this.add.graphics().setName('village-interior:library:story-table');

    // Draw the shadow and pedestal first so the tabletop correctly sits in front of the leg.
    table.fillStyle(0x70576d, 0.14);
    table.fillEllipse(x + 6, y + 62, 350, 54);
    table.fillStyle(0xb48562, 1);
    table.fillRoundedRect(x - 18, y + 36, 36, 72, 12);
    table.fillEllipse(x, y + 103, 120, 30);

    table.fillStyle(0xc79b72, 1);
    table.lineStyle(5, 0x986f58, 0.84);
    table.fillEllipse(x, y, 330, 125);
    table.strokeEllipse(x, y, 330, 125);

    // A physical open book, map sheet and a few loose story cards.
    table.fillStyle(0xfff5d8, 1);
    table.lineStyle(2, 0xba9f78, 0.8);
    table.fillRoundedRect(x - 66, y - 34, 58, 54, 8);
    table.strokeRoundedRect(x - 66, y - 34, 58, 54, 8);
    table.fillRoundedRect(x - 6, y - 34, 58, 54, 8);
    table.strokeRoundedRect(x - 6, y - 34, 58, 54, 8);
    table.lineStyle(2, 0x8aa2ad, 0.72);
    table.lineBetween(x - 54, y - 20, x - 20, y - 20);
    table.lineBetween(x + 7, y - 20, x + 40, y - 20);

    table.fillStyle(0xd8c394, 1);
    table.fillRoundedRect(x + 65, y - 30, 72, 50, 7);
    table.lineStyle(3, 0x7f9a82, 0.8);
    table.lineBetween(x + 76, y - 16, x + 118, y + 5);
    table.lineStyle(3, 0x7d8fa7, 0.75);
    table.lineBetween(x + 82, y + 7, x + 121, y - 12);

    for (const [dx, colour] of [
      [-122, 0xc9899d],
      [-97, 0x809bb7],
      [-72, 0xc5a75f],
    ] as const) {
      table.fillStyle(colour, 1);
      table.fillRoundedRect(x + dx, y + 22, 42, 28, 5);
      table.fillStyle(0xffffff, 0.36);
      table.fillRect(x + dx + 7, y + 30, 28, 3);
    }
    table.setDepth(worldDepthForY(y + 108, 0.26));
  }

  private createStoryCushion(x: number, y: number, colour: number): void {
    const cushion = this.add.graphics().setName('village-interior:library:reading-cushion');
    cushion.fillStyle(0x4d4057, 0.12);
    cushion.fillEllipse(x + 3, y + 18, 100, 30);
    cushion.fillStyle(colour, 1);
    cushion.lineStyle(4, 0x876e82, 0.58);
    cushion.fillRoundedRect(x - 47, y - 24, 94, 52, 22);
    cushion.strokeRoundedRect(x - 47, y - 24, 94, 52, 22);
    cushion.lineStyle(2, 0xffffff, 0.35);
    cushion.lineBetween(x - 25, y - 4, x + 25, y + 7);
    cushion.setDepth(worldDepthForY(y + 30, 0.08));
  }

  private createStoryReadingChair(x: number, y: number): void {
    const chair = this.add.graphics().setName('village-interior:library:reading-chair');
    chair.fillStyle(0x506b7d, 1);
    chair.lineStyle(5, 0x3d5261, 0.9);
    chair.fillRoundedRect(x - 70, y - 85, 140, 125, 42);
    chair.strokeRoundedRect(x - 70, y - 85, 140, 125, 42);
    chair.fillStyle(0x8ea9b8, 1);
    chair.fillRoundedRect(x - 57, y - 68, 114, 78, 34);
    chair.fillStyle(0xc3a0b4, 1);
    chair.fillRoundedRect(x - 48, y - 50, 96, 50, 22);
    chair.fillStyle(0x6a4f61, 1);
    chair.fillRoundedRect(x - 75, y - 5, 26, 62, 12);
    chair.fillRoundedRect(x + 49, y - 5, 26, 62, 12);
    chair.setDepth(worldDepthForY(y + 62, 0.2));
  }

  private renderInteriorOccupant(): void {
    this.occupant = null;
    this.occupantResidentId = null;

    const occupancy = getVillageInteriorOccupancyService();
    const timeState = this.timeService.getState();
    const assignment = occupancy.getInteriorAssignment(this.interiorId, timeState);
    if (
      !assignment ||
      !occupancy.isResidentAllowedInScene(assignment.residentId, this.scene.key, timeState)
    ) {
      return;
    }

    const resident = supportingResident(assignment.residentId);
    const work = getVillageInteriorAnchor(this.interiorId, assignment.workAnchorId);
    const presentation = createVillageInteriorResidentPresentation(this, resident, {
      x: work.position.x,
      y: work.position.y,
      displaySize:
        this.interiorId === 'bakery'
          ? { width: 152, height: 128 }
          : resolveSupportingResidentDisplaySize(1.1),
      accessories: assignment.supportedRoleAccessories,
    });
    presentation.container.setData('occupancy-role', assignment.role);
    this.occupant = presentation.container;
    this.occupantResidentId = assignment.residentId;
  }

  private refreshInteriorOccupancy(): void {
    if (!this.homeVisit) {
      return;
    }

    this.occupant?.destroy(true);
    this.occupant = null;
    this.occupantResidentId = null;
    this.renderInteriorOccupant();
    this.registerInteractions();
  }

  private registerInteractions(): void {
    const map = getVillageInteriorMap(this.interiorId);
    const targets: InteractionTarget[] = [
      {
        id: `interaction:village-interior:${this.interiorId}:exit`,
        label: 'Sunbeam Village',
        actionLabel: 'Go outside',
        actionKind: 'enter',
        position: this.homeVisit ? map.anchors.exit.position : map.anchors.exit.approach,
        ...(this.homeVisit
          ? { approachPosition: map.anchors.exit.approach, directArea: { width: 225, height: 78 } }
          : this.interiorId === 'library'
            ? {}
            : { directArea: { width: 230, height: 92, offsetY: 68 } }),
        interactionRadius: 145,
        priority: 40,
        result: { type: 'callback', activate: () => this.leaveInterior() },
      },
    ];

    if (this.interiorId === 'bakery') {
      targets.push(...this.createBakeryInteractions());
    } else if (this.interiorId === 'library') {
      targets.push(...this.createStoryHouseInteractions());
    } else if (this.homeVisit) {
      targets.push(
        ...this.homeVisit.targets(Boolean(this.occupant)),
        ...this.createCottageResidentInteraction(this.interiorId),
      );
    } else {
      targets.push(...this.createThreadInteractions());
    }

    getSceneInteractionRegistry(this).replaceOwnerTargets(INTERIOR_INTERACTION_OWNER, targets);
  }

  private createBakeryInteractions(): InteractionTarget[] {
    const counter = getVillageInteriorAnchor('bakery', 'counter');
    const worker = getVillageInteriorAnchor('bakery', 'npc-work');
    const recipes = getVillageInteriorAnchor('bakery', 'primary-feature');
    const cake = getVillageInteriorAnchor('bakery', 'secondary-feature');
    const targets: InteractionTarget[] = [
      {
        id: 'interaction:village-interior:bakery:counter',
        directArea: { width: 390, height: 236, offsetX: 0, offsetY: -175 },
        label: 'Bakery counter',
        actionLabel: 'Browse',
        actionKind: 'buy',
        position: counter.approach,
        // Stand in the clear strip between the case and the cupcake stand.
        // The old destination fell inside the stand's navigation margin.
        approachPosition: { x: 470, y: 552 },
        interactionRadius: 155,
        priority: 28,
        result: { type: 'callback', activate: () => this.openBakeryCounter('pastries') },
      },
      {
        id: 'interaction:village-interior:bakery:bread-counter',
        directArea: { width: 390, height: 236, offsetX: 0, offsetY: -175 },
        label: 'Fresh bread counter',
        actionLabel: 'Browse',
        actionKind: 'buy',
        position: { x: 1090, y: 565 },
        approachPosition: { x: 1030, y: 552 },
        interactionRadius: 155,
        priority: 28,
        result: { type: 'callback', activate: () => this.openBakeryCounter('bread') },
      },
      {
        id: 'interaction:village-interior:bakery:doughnuts',
        directArea: { width: 157, height: 181, offsetX: 0, offsetY: -116 },
        label: 'Doughnut display',
        actionLabel: 'Browse',
        actionKind: 'buy',
        position: { x: 1080, y: 755 },
        interactionRadius: 145,
        priority: 27,
        result: { type: 'callback', activate: () => this.openBakeryCounter('doughnuts') },
      },
      {
        id: 'interaction:village-interior:bakery:cupcakes',
        directArea: { width: 157, height: 181, offsetX: 0, offsetY: -116 },
        label: 'Cupcake tower',
        actionLabel: 'Browse',
        actionKind: 'buy',
        position: { x: 420, y: 755 },
        interactionRadius: 145,
        priority: 27,
        result: { type: 'callback', activate: () => this.openBakeryCounter('cupcakes') },
      },
      {
        id: 'interaction:village-interior:bakery:cake-table',
        directArea: { width: 252, height: 223, offsetX: 0, offsetY: -165 },
        label: 'Wobbly Cake table',
        actionLabel: 'Bake a cake',
        actionKind: 'use',
        position: cake.approach,
        interactionRadius: 145,
        priority: 22,
        result: { type: 'callback', activate: () => this.openCakePlan() },
      },
      {
        id: 'interaction:village-interior:bakery:recipes',
        directArea: { width: 123, height: 206, offsetX: -130, offsetY: -16 },
        label: 'Recipe shelf',
        actionLabel: this.shouldShowBakeryMapCorner() ? 'Search' : 'Browse',
        actionKind: 'inspect',
        position: recipes.approach,
        interactionRadius: 145,
        priority: 20,
        result: {
          type: 'callback',
          activate: () => {
            if (this.shouldShowBakeryMapCorner()) {
              this.findBakeryMapCorner();
              return;
            }
            const save = getBrowserSaveService().load();
            this.showFeedback(
              save?.world.flags[TANSY_MAP_HUNT_ACTIVE_FLAG] === true
                ? getTansyMapGuidance(save)
                : 'Maple’s recipe shelf contains berry buns, cloud biscuits and one page simply labelled “TRY MORE SPRINKLES”.',
              recipes.approach,
            );
          },
        },
      },
    ];

    if (this.occupant) {
      targets.push({
        id: 'interaction:village-interior:bakery:baker',
        directArea: { width: 166, height: 161, offsetX: 0, offsetY: -35 },
        label: 'Cinnamon',
        actionLabel: 'Talk',
        actionKind: 'talk',
        position: worker.position,
        approachPosition: worker.approach,
        interactionRadius: 160,
        priority: 35,
        result: { type: 'callback', activate: () => this.openBakeryBakerConversation() },
      });
    }
    return targets;
  }

  private createStoryHouseInteractions(): InteractionTarget[] {
    const worker = getVillageInteriorAnchor('library', 'npc-work');
    const storyTable = getVillageInteriorAnchor('library', 'primary-feature');
    const clueShelf = getVillageInteriorAnchor('library', 'secondary-feature');
    const targets: InteractionTarget[] = [
      {
        id: 'interaction:village-interior:library:story-table',
        label: 'Round story table',
        actionLabel: 'Browse stories',
        actionKind: 'inspect',
        position: storyTable.approach,
        interactionRadius: 155,
        priority: 24,
        result: { type: 'callback', activate: () => this.openStoryLibrary() },
      },
      {
        id: 'interaction:village-interior:library:clues',
        label: 'Valley clue cabinet',
        actionLabel: 'Check clues',
        actionKind: 'inspect',
        position: clueShelf.approach,
        interactionRadius: 155,
        priority: 20,
        result: {
          type: 'callback',
          activate: () =>
            this.showFeedback(
              new StoryHouseService(getBrowserSaveService()).getCurrentClue(),
              clueShelf.approach,
            ),
        },
      },
    ];

    if (this.occupant) {
      targets.push({
        id: 'interaction:village-interior:library:storykeeper',
        label: 'Quill',
        actionLabel: 'Talk',
        actionKind: 'talk',
        position: worker.position,
        approachPosition: worker.approach,
        interactionRadius: 211,
        priority: 35,
        directArea: {
          width: 180,
          height: 190,
          name: 'interaction-direct-zone:interaction:village-interior:library:storykeeper',
        },
        result: { type: 'callback', activate: () => this.openStoryKeeperConversation() },
      });
    }
    return targets;
  }

  private createCottageResidentInteraction(interiorId: VillageInteriorId): InteractionTarget[] {
    if (!this.occupant || !this.occupantResidentId) {
      return [];
    }

    const assignment = getVillageInteriorOccupancyService().getInteriorAssignment(
      interiorId,
      this.timeService.getState(),
    );
    if (!assignment || assignment.residentId !== this.occupantResidentId) {
      return [];
    }

    const resident = supportingResident(assignment.residentId);
    const home = getVillageInteriorAnchor(interiorId, 'npc-work');
    return [
      {
        id: `interaction:village-interior:${interiorId}:resident`,
        label: resident.name,
        actionLabel: 'Talk',
        actionKind: 'talk',
        position: home.position,
        approachPosition: home.approach,
        interactionRadius: 211,
        priority: 35,
        directArea: {
          width: 175,
          height: 180,
          name: `interaction-direct-zone:interaction:village-interior:${interiorId}:resident`,
        },
        result: {
          type: 'callback',
          activate: () => this.openCottageResidentConversation(resident.id),
        },
      },
    ];
  }

  private openCottageResidentConversation(residentId: SupportingResidentId): void {
    const resident = supportingResident(residentId);
    const preferredLineIndex = this.timeService.getState() === 'night' ? 1 : 0;
    const message =
      this.homeVisit?.greeting() ??
      resident.talk.lines[preferredLineIndex] ??
      resident.talk.lines[0] ??
      'Hello!';
    getWorldConversationPresenter().startShort(this, resident.id, resident.name, message);
  }

  private createThreadInteractions(): InteractionTarget[] {
    const counter = getVillageInteriorAnchor('accessory-shop', 'counter');
    const worker = getVillageInteriorAnchor('accessory-shop', 'npc-work');
    const display = getVillageInteriorAnchor('accessory-shop', 'primary-feature');
    const mirror = getVillageInteriorAnchor('accessory-shop', 'secondary-feature');
    const targets: InteractionTarget[] = [
      {
        id: 'interaction:village-interior:accessory-shop:counter',
        directArea: { width: 390, height: 190, offsetX: 0, offsetY: -153 },
        label: 'Style desk',
        actionLabel: 'Browse',
        actionKind: 'buy',
        position: counter.approach,
        interactionRadius: 155,
        priority: 28,
        result: { type: 'callback', activate: () => this.openThreadShop('accessories') },
      },
      {
        id: 'interaction:village-interior:accessory-shop:wall-rack',
        directArea: { width: 157, height: 247, offsetX: -105, offsetY: -56 },
        label: 'Ribbon wall',
        actionLabel: 'Browse wearables',
        actionKind: 'buy',
        position: { x: 385, y: 570 },
        interactionRadius: 145,
        priority: 23,
        result: { type: 'callback', activate: () => this.openThreadShop('accessories') },
      },
      {
        id: 'interaction:village-interior:accessory-shop:display',
        directArea: { width: 196, height: 147, offsetX: 15, offsetY: -143 },
        label: 'Accessory gallery',
        actionLabel: 'Browse wearables',
        actionKind: 'buy',
        position: display.approach,
        interactionRadius: 145,
        priority: 22,
        result: { type: 'callback', activate: () => this.openThreadShop('accessories') },
      },
      {
        id: 'interaction:village-interior:accessory-shop:home-display',
        directArea: { width: 205, height: 146, offsetX: 0, offsetY: -132 },
        label: 'Cottage accents',
        actionLabel: 'Browse décor',
        actionKind: 'buy',
        position: { x: 830, y: 825 },
        interactionRadius: 150,
        priority: 22,
        result: { type: 'callback', activate: () => this.openThreadShop('decorations') },
      },
      {
        id: 'interaction:village-interior:accessory-shop:mirror',
        directArea: { width: 163, height: 218, offsetX: 110, offsetY: -143 },
        label: 'Dressing mirror',
        actionLabel: 'Try on',
        actionKind: 'use',
        position: mirror.approach,
        interactionRadius: 140,
        priority: 18,
        result: { type: 'callback', activate: () => this.openThreadWardrobe() },
      },
    ];

    if (this.occupant) {
      targets.push({
        id: 'interaction:village-interior:accessory-shop:shopkeeper',
        label: 'Velvet',
        actionLabel: 'Talk',
        actionKind: 'talk',
        position: worker.position,
        approachPosition: worker.approach,
        interactionRadius: 211,
        priority: 35,
        directArea: {
          width: 180,
          height: 190,
          name: 'interaction-direct-zone:interaction:village-interior:accessory-shop:shopkeeper',
        },
        result: { type: 'callback', activate: () => this.openThreadShopkeeperConversation() },
      });
    }

    return targets;
  }

  private openBakeryCounter(
    section: BakerySectionId | 'sell' = this.bakerySection,
    message = '',
    basket?: { offers: BakeryOffers; amounts: number[] },
  ): void {
    if (section !== 'sell') this.bakerySection = section;
    this.bakeryShopFeedback = message;
    const bakery = new BakeryService(getBrowserSaveService());
    const stock = section === 'sell' ? [] : bakery.listStock();
    const visibleStock = stock.filter((item) => item.section === section);
    this.openOverlay();
    if (!this.overlay) {
      return;
    }

    const title = this.add
      .text(GAME_WIDTH / 2, 126, 'Cinnamon’s Bakery', {
        color: '#563f63',
        fontFamily: UI_FONT,
        fontSize: '28px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setName('bakery-shop-title')
      .setScrollFactor(0);
    const note = this.add
      .text(
        GAME_WIDTH / 2,
        158,
        section === 'sell'
          ? message ||
              'Use + or All to choose treats. Each earns ' +
                formatShimmers(1) +
                '. Quest and Arcade items stay safe.'
          : 'Fresh batches arrive every morning.',
        {
          color: '#806985',
          fontFamily: UI_FONT,
          fontSize: section === 'sell' ? '17px' : '16px',
          fontStyle: 'bold',
        },
      )
      .setOrigin(0.5)
      .setScrollFactor(0);
    this.overlay.add([title, note]);

    const tabs = [...BAKERY_SECTIONS, { id: 'sell', label: 'Sell', icon: '★' }] as const;
    tabs.forEach((tab, index) => {
      const x = 228 + index * 206;
      const selected = tab.id === section;
      const surface = this.add.graphics().setScrollFactor(0);
      surface.fillStyle(0x4b3045, 0.12);
      surface.fillRoundedRect(x - 92 + 4, 188 + 4, 184, 52, 18);
      surface.fillStyle(selected ? 0xf3d9a4 : 0xead4ee, 1);
      surface.lineStyle(3, selected ? 0xb7834e : 0xb486a8, 0.95);
      surface.fillRoundedRect(x - 92, 188, 184, 52, 18);
      surface.strokeRoundedRect(x - 92, 188, 184, 52, 18);
      const hit = this.add
        .rectangle(x, 214, 196, 64, 0xffffff, 0.001)
        .setAlpha(0.001)
        .setInteractive({ useHandCursor: true })
        .setScrollFactor(0);
      const count =
        section !== 'sell' && tab.id !== 'sell'
          ? stock.filter((item) => item.section === tab.id).length
          : '';
      const label = this.add
        .text(x + 17, 214, tab.label + (count ? `  ${count}` : ''), {
          color: selected ? '#5c361c' : '#532750',
          fontFamily: UI_FONT,
          fontSize: '16px',
          fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setScrollFactor(0);
      hit.setName(`bakery-tab-${tab.id}`).on('pointerdown', () => this.openBakeryCounter(tab.id));
      const illustration =
        tab.id === 'sell'
          ? 'coin'
          : (
              {
                bread: 'item:honey-oat-loaf',
                pastries: 'item:berry-bun',
                doughnuts: 'item:strawberry-star-doughnut',
                cupcakes: 'item:moonflower-cupcake',
              } as const
            )[tab.id];
      this.overlay?.add([
        surface,
        shopIllustration(this, illustration, x - 67, 213, 36),
        hit,
        label,
      ]);
    });

    if (section === 'sell') {
      const offers = basket?.offers ?? bakeryOffers(getBrowserSaveService());
      this.drawSaleBasket(offers, basket?.amounts ?? offers?.items.map(() => 0) ?? []);
      if (offers) return;
    }
    visibleStock.forEach((item, index) => {
      if (!this.overlay) return;
      const status = !item.isUnlocked
        ? (item.unlockHint ?? 'Locked')
        : item.isOwned
          ? 'Owned ✓'
          : item.isSoldOut
            ? 'Sold out • back tomorrow'
            : `${formatShimmers(item.price)} • ${item.remainingStock}/${item.maxDailyStock} left`;
      const button = shopCard(this, this.overlay, {
        item: item.definition.id,
        title: item.definition.name,
        detail: status,
        index,
        count: visibleStock.length,
        boutique: false,
        locked: !item.isUnlocked || item.isSoldOut,
      });
      this.createOverlayButton(
        button.x,
        button.y,
        item.isOwned
          ? 'Yours'
          : !item.isUnlocked
            ? 'Locked'
            : item.isSoldOut
              ? 'Sold out'
              : `Buy • ${formatShimmers(item.price)}`,
        () => this.buyBakeryItem(item.definition.id),
        item.isUnlocked && !item.isOwned && !item.isSoldOut,
        236,
        46,
      );
    });

    if (this.bakeryShopFeedback) {
      const feedback = this.add
        .text(GAME_WIDTH / 2, 610, this.bakeryShopFeedback, {
          color: '#704d61',
          fontFamily: UI_FONT,
          fontSize: '16px',
          fontStyle: 'bold',
          align: 'center',
          wordWrap: { width: 700 },
        })
        .setOrigin(0.5)
        .setScrollFactor(0);
      this.overlay.add(feedback);
    }

    this.createOverlayButton(
      GAME_WIDTH / 2,
      660,
      'Back to the bakery',
      () => this.closeOverlay(),
      true,
      250,
      46,
    );
  }

  private saleText(
    x: number,
    y: number,
    text: string,
    size: number,
    name: string,
    colour = '#563f63',
  ) {
    const label = this.add
      .text(x, y, text, {
        fontFamily: UI_FONT,
        fontSize: `${size}px`,
        fontStyle: 'bold',
        color: colour,
        align: 'center',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setName(name);
    this.overlay?.add(label);
  }

  private drawSaleBasket(offers: BakeryOffers | null, amounts: number[]): void {
    if (!offers) {
      this.saleText(
        640,
        380,
        'Your Bag could not be read. Please try again.',
        20,
        'bakery-read-error',
      );
      return;
    }
    const quote = offers.quote(amounts);
    offers.items.forEach(({ item, owned, unlockHint }, i) => {
      const x = i < 4 ? 116 : 648;
      const y = 290 + (i % 4) * 80;
      const selected = amounts[i];
      const card = this.add.graphics().setScrollFactor(0);
      card
        .fillStyle(selected ? 0xe1f5df : owned ? 0xfffcf5 : 0xf3edef)
        .lineStyle(2, selected ? 0x67ad92 : owned ? 0xd7a4ac : 0xd8c9d8)
        .fillRoundedRect(x, y - 35, 516, 70, 17)
        .strokeRoundedRect(x, y - 35, 516, 70, 17);
      card.fillStyle(owned ? 0xfae4c6 : 0xe6dbe6).fillCircle(x + 35, y, 25);
      this.overlay?.add(card);
      this.overlay?.add(shopIllustration(this, item.id, x + 35, y, 46).setName(`bakery-icon-${i}`));
      this.saleText(x + 177, y - 12, item.name, 16, `bakery-item-${i}`);
      this.saleText(
        x + 177,
        y + 13,
        owned ? `${owned} in Bag · ${owned - selected} left` : unlockHint || 'None to sell',
        15,
        `bakery-owned-${i}`,
        selected ? '#23654f' : '#795976',
      );
      const change = (amount: number) => {
        const next = amounts.slice();
        next[i] = amount;
        this.openBakeryCounter('sell', '', { offers, amounts: next });
      };
      this.createOverlayButton(
        x + 323,
        y,
        '−',
        () => change(selected - 1),
        selected > 0,
        52,
        50,
        `bakery-minus-${i}`,
      );
      this.saleText(x + 378, y, String(selected), 21, `bakery-quantity-${i}`);
      this.createOverlayButton(
        x + 432,
        y,
        '+',
        () => change(selected + 1),
        selected < owned,
        52,
        50,
        `bakery-plus-${i}`,
      );
      if (owned > 0)
        this.createOverlayButton(
          x + 489,
          y,
          selected === owned ? 'Undo' : 'All',
          () => change(selected === owned ? 0 : owned),
          true,
          42,
          50,
          `bakery-all-${i}`,
        );
    });
    this.saleText(640, 600, `You have ${formatShimmers(offers.balance)}`, 19, 'bakery-wallet');
    this.createOverlayButton(
      271,
      648,
      'Back to the bakery',
      () => this.closeOverlay(),
      true,
      268,
      54,
      'bakery-exit',
    );
    this.createOverlayButton(
      640,
      648,
      'Clear selection',
      () => this.openBakeryCounter('sell'),
      !!quote,
      250,
      54,
      'bakery-clear',
    );
    this.createOverlayButton(
      1000,
      648,
      quote
        ? `Review · ${formatShimmers(quote.proceeds)}`
        : offers.items.some((item) => item.owned)
          ? 'Choose items above'
          : 'No spare treats today',
      () => {
        if (quote) this.reviewSale(offers, amounts, quote);
      },
      !!quote,
      300,
      54,
      'bakery-review',
    );
  }

  private reviewSale(offers: BakeryOffers, amounts: number[], quote: BakeryQuote): void {
    this.openOverlay();
    this.saleText(640, 119, 'Sell to Cinnamon?', 30, 'bakery-sale-review');
    this.saleText(640, 156, 'Only the treats below will leave your Bag.', 18, 'bakery-sale-note');
    const columns = quote.lines.length > 4 ? 2 : 1;
    const rows = Math.ceil(quote.lines.length / columns);
    quote.lines.forEach(({ item, owned, quantity }, index) => {
      const x = columns === 1 ? 640 : index < rows ? 375 : 905;
      const y = 322 + ((index % rows) - (rows - 1) / 2) * 68;
      const row = this.add.graphics().setScrollFactor(0);
      row
        .fillStyle(0xfffcf5)
        .lineStyle(2, 0xe2bdad)
        .fillRoundedRect(x - 254, y - 30, 508, 60, 16)
        .strokeRoundedRect(x - 254, y - 30, 508, 60, 16);
      this.overlay?.add(row);
      this.overlay?.add(
        shopIllustration(this, item.id, x - 216, y, 46).setName(`bakery-review-icon-${index}`),
      );
      this.saleText(x - 44, y - 11, `${quantity} × ${item.name}`, 18, `bakery-line-${index}`);
      this.saleText(
        x - 44,
        y + 13,
        `${owned - quantity} left in your Bag`,
        15,
        `bakery-left-${index}`,
      );
      this.saleText(x + 178, y, formatShimmers(quantity), 17, `bakery-value-${index}`, '#23654f');
    });
    this.saleText(
      640,
      491,
      `You get ${formatShimmers(quote.proceeds)}`,
      26,
      'bakery-proceeds',
      '#23654f',
    );
    this.saleText(
      640,
      534,
      `New balance  ·  ${formatShimmers(quote.after)}`,
      21,
      'bakery-new-balance',
    );
    this.createOverlayButton(
      294,
      612,
      'Cancel',
      () => this.openBakeryCounter('sell'),
      true,
      238,
      62,
      'bakery-cancel',
    );
    this.createOverlayButton(
      984,
      612,
      'Edit selection',
      () => this.openBakeryCounter('sell', '', { offers, amounts }),
      true,
      250,
      62,
      'bakery-edit',
    );
    this.createOverlayButton(
      640,
      612,
      `Sell for ${formatShimmers(quote.proceeds)}`,
      () => {
        const result = quote.confirm();
        if (result === 'sold') this.refreshBalance();
        this.openBakeryCounter(
          'sell',
          result === 'sold'
            ? `Thank you! You earned ${formatShimmers(quote.proceeds)}!`
            : result === 'failed'
              ? 'Could not save the sale. Please try again.'
              : 'Your Bag changed. Please choose again.',
        );
      },
      true,
      286,
      62,
      'bakery-confirm',
    );
  }

  private openOverlay(): void {
    this.closeOverlay();
    setInteractionModalActive(this, true);
    this.overlay = this.add.container(0, 0).setDepth(20_500).setScrollFactor(0);

    const shade = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x493c50, 0.68)
      .setInteractive()
      .setScrollFactor(0);

    const panel = this.add.graphics().setScrollFactor(0);
    panel.fillStyle(0x24192b, 0.2);
    panel.fillRoundedRect(91, 82, 1110, 618, 30);
    panel.fillStyle(0xfff7e7, 1);
    panel.lineStyle(5, 0xc98eb7, 0.95);
    panel.fillRoundedRect(80, 70, 1110, 618, 30);
    panel.strokeRoundedRect(80, 70, 1110, 618, 30);
    panel.fillStyle(0xead4ee, 0.22);
    panel.fillRoundedRect(98, 88, 1074, 94, 22);

    this.overlay.add([shade, panel]);
    shopHeading(this, this.overlay);
  }

  private createOverlayButton(
    x: number,
    y: number,
    labelText: string,
    onPress: () => void,
    enabled = true,
    width = 260,
    height = 58,
    objectName?: string,
  ): void {
    if (!this.overlay) {
      return;
    }

    const fill = enabled ? UI_COLOURS.gold : UI_COLOURS.lavender;
    const stroke = enabled ? UI_COLOURS.goldStrong : UI_COLOURS.lavenderStrong;
    const surface = this.add.graphics().setScrollFactor(0);
    surface.fillStyle(0x4b3045, 0.12);
    surface.fillRoundedRect(x - width / 2 + 4, y - height / 2 + 5, width, height, 16);
    surface.fillStyle(fill, enabled ? 1 : 0.62);
    surface.lineStyle(3, stroke, 0.95);
    surface.fillRoundedRect(x - width / 2, y - height / 2, width, height, 16);
    surface.strokeRoundedRect(x - width / 2, y - height / 2, width, height, 16);

    const hit = this.add
      .rectangle(x, y, width + 8, height + 8, 0xffffff, 0.001)
      .setAlpha(0.001)
      .setScrollFactor(0);
    const label = this.add
      .text(x, y, labelText, {
        color: UI_COLOURS.ink,
        fontFamily: UI_FONT,
        fontSize: height <= 42 ? '12px' : '16px',
        fontStyle: 'bold',
        align: 'center',
      })
      .setOrigin(0.5)
      .setScrollFactor(0);

    if (objectName) {
      label.setName(objectName);
    }

    if (enabled) {
      const hoverIn = () => surface.setAlpha(0.9);
      const hoverOut = () => surface.setAlpha(1);
      hit.setInteractive({ useHandCursor: true });
      hit.on('pointerdown', onPress);
      hit.on('pointerover', hoverIn);
      hit.on('pointerout', hoverOut);
      if (objectName) {
        label.setInteractive({ useHandCursor: true });
        label.on('pointerdown', onPress);
        label.on('pointerover', hoverIn);
        label.on('pointerout', hoverOut);
      }
    }

    this.overlay.add([surface, hit, label]);
  }

  private closeOverlay(): void {
    if (!this.overlay) {
      return;
    }
    this.overlay.destroy(true);
    this.overlay = null;
    setInteractionModalActive(this, false);
  }

  private buyBakeryItem(itemId: ItemId): void {
    if (!this.purchaseGuard.tryBegin(itemId, this.time.now)) {
      return;
    }

    const result = new BakeryService(getBrowserSaveService()).purchase(itemId);
    if (result.type === 'purchased') {
      this.bakeryShopFeedback = `✨ ${result.item.name} added to your bag. ${formatShimmers(result.balance)} left.`;
      if (!isReducedMotionEnabled()) this.cameras.main.flash(90, 255, 236, 178, false);
    } else if (result.type === 'insufficient-funds') {
      this.bakeryShopFeedback = `You need ${formatShimmers(result.shortfall, 'more')} for ${result.item.name}.`;
    } else if (result.type === 'locked') {
      this.bakeryShopFeedback = result.unlockHint;
    } else if (result.type === 'sold-out') {
      this.bakeryShopFeedback = `${result.item.name} is sold out until the next morning.`;
    } else if (result.type === 'persistence-failed') {
      this.bakeryShopFeedback = 'That did not save, so no Shimmer was spent. Please try again.';
    } else {
      this.bakeryShopFeedback = `${result.item.name} is already safely in your collection.`;
    }

    this.refreshBalance();
    this.openBakeryCounter(this.bakerySection, this.bakeryShopFeedback);
  }

  private openBakeryBakerConversation(): void {
    const presenter = getWorldConversationPresenter();
    presenter.startChoice(
      this,
      'resident:cinnamon',
      'Cinnamon',
      'Cinnamon smiles from between the counters. “What can I help you with?”',
      [
        { id: 'shop', label: 'Shop' },
        {
          id: 'talk',
          label: 'Talk about something else',
          followUpMessage: this.getBakeryBakerConversationLine(),
        },
      ],
      {
        onChoice: (choiceId) => {
          if (choiceId !== 'shop') {
            return;
          }
          this.time.delayedCall(0, () => this.openBakeryCounter('pastries'));
        },
      },
    );
  }

  private getBakeryBakerConversationLine(): string {
    const progress = getBrowserQuestEngine().getProgress(MAPLE_CAKE_QUEST_ID);
    if (progress.status === 'not-started') {
      return 'Maple has been sketching a celebration cake outside. If she recruits you, I have plenty of bowls and absolutely no fear of sprinkles.';
    }
    if (questIsAt(MAPLE_CAKE_QUEST_ID, 1)) {
      return 'Maple has left her recipe cards on the Wobbly Cake table. Measure carefully, stir smoothly and build the wobble yourself.';
    }
    if (questIsAt(MAPLE_CAKE_QUEST_ID, 4)) {
      return 'That cake is gloriously uneven. Maple is outside and definitely needs to see what you made.';
    }
    if (progress.status === 'completed') {
      return 'Maple’s Wobbly Cake is officially a Bakery favourite now. The cake table is always open, and I’ll buy a good bake from you for Shimmer.';
    }
    return 'Everything on the counter is fresh today. The Berry Buns disappear fastest, but the Cloud Biscuits make the best crumbs.';
  }

  private openCakePlan(): void {
    const progress = getBrowserQuestEngine().getProgress(MAPLE_CAKE_QUEST_ID);
    const anchor = getVillageInteriorAnchor('bakery', 'secondary-feature').approach;
    if (progress.status === 'not-started') {
      this.showFeedback(
        'Maple is usually just outside the Bakery. Talk to her about her Wobbly Cake idea first.',
        anchor,
      );
      return;
    }
    if (progress.status === 'completed') {
      this.openRepeatBakeConfirmation();
      return;
    }
    if (!questIsAt(MAPLE_CAKE_QUEST_ID, 1)) {
      this.showFeedback(
        'Maple’s cake is already baked. Head outside so she can see your magnificently wobbly design.',
        anchor,
      );
      return;
    }

    void this.launchMapleBakingActivity('quest');
  }

  private openRepeatBakeConfirmation(): void {
    const balance = new ShimmerEconomyService(getBrowserSaveService()).getBalance();
    const canAfford = balance >= MAPLE_REPEAT_BAKE_COST;

    this.openOverlay();
    if (!this.overlay) {
      return;
    }

    const title = this.add
      .text(GAME_WIDTH / 2, 220, '🎂 Bake another Wobbly Cake?', {
        color: UI_COLOURS.ink,
        fontFamily: UI_FONT,
        fontSize: '30px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setName('h3-r2-repeat-confirm:title');

    const message = this.add
      .text(
        GAME_WIDTH / 2,
        310,
        `Pay ${formatShimmers(MAPLE_REPEAT_BAKE_COST)} for fresh ingredients?\nThe Bakery will buy your finished cake for 1–${formatShimmers(3)} depending on its Wobble Score.`,
        {
          color: UI_COLOURS.softInk,
          fontFamily: UI_FONT,
          fontSize: '17px',
          fontStyle: 'bold',
          align: 'center',
          lineSpacing: 8,
          wordWrap: { width: 720 },
        },
      )
      .setOrigin(0.5)
      .setScrollFactor(0);

    const balanceText = this.add
      .text(
        GAME_WIDTH / 2,
        405,
        canAfford
          ? `You have ${formatShimmers(balance)} ✨`
          : `You have ${formatShimmers(balance)} ✨ — you need ${formatShimmers(MAPLE_REPEAT_BAKE_COST)} to bake again.`,
        {
          color: canAfford ? UI_COLOURS.ink : '#9a6474',
          fontFamily: UI_FONT,
          fontSize: '16px',
          fontStyle: 'bold',
          align: 'center',
        },
      )
      .setOrigin(0.5)
      .setScrollFactor(0);

    this.overlay.add([title, message, balanceText]);

    this.createOverlayButton(
      GAME_WIDTH / 2 - 165,
      525,
      canAfford ? `Yes • Pay ${formatShimmers(MAPLE_REPEAT_BAKE_COST)}` : 'Not enough Shimmer',
      () => {
        this.closeOverlay();
        void this.launchMapleBakingActivity('repeatable');
      },
      canAfford,
      280,
      58,
      'h3-r2-repeat-confirm:yes',
    );
    this.createOverlayButton(
      GAME_WIDTH / 2 + 165,
      525,
      'No • Maybe later',
      () => this.closeOverlay(),
      true,
      280,
      58,
      'h3-r2-repeat-confirm:no',
    );
  }

  private async launchMapleBakingActivity(mode: 'quest' | 'repeatable'): Promise<void> {
    await launchMiniGame(this, {
      gameId: MINI_GAME_IDS.wobblyCake,
      source: 'world',
      worldContext: {
        locationId: this.interiorId,
        interactionId: 'interaction:bakery:wobbly-cake',
        questContext: mode,
      },
      sceneData: { mode },
    });
  }

  private shouldShowBakeryMapCorner(): boolean {
    const saveService = getBrowserSaveService();
    const save = saveService.load() ?? saveService.createNewGame();
    const discovery = new DiscoveryService(saveService);
    return (
      save.world.flags[TANSY_MAP_HUNT_ACTIVE_FLAG] === true &&
      discovery.hasDiscovery(TANSY_NOTICE_MAP_CORNER_DISCOVERY_ID) &&
      !discovery.hasDiscovery(TANSY_BAKERY_MAP_CORNER_DISCOVERY_ID)
    );
  }

  private findBakeryMapCorner(): void {
    const service = new DiscoveryService(getBrowserSaveService());
    const anchor = getVillageInteriorAnchor('bakery', 'primary-feature').approach;
    if (service.hasDiscovery(TANSY_BAKERY_MAP_CORNER_DISCOVERY_ID)) {
      this.showFeedback('The flour-dusted map corner is already safely with you.', anchor);
      return;
    }
    service.unlockDiscovery(TANSY_BAKERY_MAP_CORNER_DISCOVERY_ID);
    this.showFeedback(
      '🗺️ 2 of 3 map corners found! Next, inspect the sunny little sundial in the Village square.',
      anchor,
    );
    if (!isReducedMotionEnabled()) this.cameras.main.flash(100, 255, 239, 186, false);
    this.registerInteractions();
  }

  private openStoryKeeperConversation(): void {
    getWorldConversationPresenter().startChoice(
      this,
      'resident:quill',
      'Quill',
      'Quill closes a little blue book around a silver bookmark. “Looking for a story or just a quiet corner?”',
      [
        { id: 'library', label: 'Browse the library' },
        { id: 'quick-animal', label: 'Something quick with animals' },
        { id: 'longer-story', label: 'A longer story' },
        {
          id: 'talk',
          label: 'Talk about something else',
          followUpMessage:
            'The newest Valley story cards live with the rest of the library now. I like watching the shelves fill up with adventures that really happened.',
        },
      ],
      {
        onChoice: (choiceId) => {
          if (choiceId === 'library') {
            this.time.delayedCall(0, () => this.openStoryLibrary());
          } else if (choiceId === 'quick-animal') {
            this.time.delayedCall(0, () =>
              this.openStoryLibrary({ genre: 'Animals', length: 'Quick Read' }),
            );
          } else if (choiceId === 'longer-story') {
            this.time.delayedCall(0, () => this.openStoryLibrary({ length: 'Longer Read' }));
          }
        },
      },
    );
  }

  private openStoryLibrary(
    initialFilters: { format?: string; genre?: string; audience?: string; length?: string } = {},
  ): void {
    if (this.storyReader || this.storyReaderLockActive) {
      return;
    }

    this.closeOverlay();
    const request = ++this.storyReaderRequest;
    this.setStoryReaderLock(true);

    void import('../storyLibrary/StoryReaderOverlay')
      .then(({ StoryReaderOverlay }) => {
        if (request !== this.storyReaderRequest || !this.sys.isActive()) {
          this.setStoryReaderLock(false);
          return;
        }

        let reader: StoryReaderHandle;
        reader = new StoryReaderOverlay({
          initialFilters,
          onClose: () => {
            if (this.storyReader === reader) {
              this.storyReader = null;
            }
            this.setStoryReaderLock(false);
            this.time.delayedCall(0, () => {
              if (
                this.sys.isActive() &&
                !this.storyReader &&
                !this.overlay &&
                !getWorldConversationPresenter().isActive(this)
              ) {
                this.setStoryReaderLock(false);
              }
            });
          },
        });
        this.storyReader = reader;
        reader.mount();
      })
      .catch(() => {
        if (request !== this.storyReaderRequest) {
          return;
        }
        this.setStoryReaderLock(false);
        this.showFeedback(
          'The library book would not open just now. Quill has kept your place safe.',
          getVillageInteriorAnchor('library', 'primary-feature').approach,
        );
      });
  }

  private closeStoryLibrary(): void {
    this.storyReaderRequest += 1;
    const reader = this.storyReader;
    this.storyReader = null;
    reader?.destroy();
    this.setStoryReaderLock(false);
  }

  private setStoryReaderLock(active: boolean): void {
    this.storyReaderLockActive = active;
    setInteractionModalActive(this, active);
  }

  private readStoryCard(): void {
    const service = new StoryHouseService(getBrowserSaveService());
    const cards = service.listCards().filter(({ unlocked }) => unlocked);
    const anchor = getVillageInteriorAnchor('library', 'primary-feature').approach;
    if (cards.length === 0) {
      this.showFeedback(
        'No story cards have reached the shelves yet. Exploring the valley will change that.',
        anchor,
      );
      return;
    }
    const unread = cards.filter(({ read }) => !read);
    const pool = unread.length > 0 ? unread : cards;
    const card = pool[this.storyCardCursor % pool.length];
    this.storyCardCursor += 1;
    if (!card) {
      return;
    }
    service.readCard(card.id);
    this.showFeedback(`${card.icon} ${card.title}\n${card.text}`, anchor);
  }

  private openThreadWardrobe(): void {
    const wardrobe = new TwinkleWardrobeService(getBrowserSaveService());
    const options = wardrobe.listOwnedWearables();
    this.openOverlay();
    if (!this.overlay) {
      return;
    }

    const title = this.add
      .text(GAME_WIDTH / 2, 126, 'Dressing Mirror', {
        color: '#563f63',
        fontFamily: UI_FONT,
        fontSize: '28px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setName('twinkle-wardrobe-title')
      .setScrollFactor(0);
    const note = this.add
      .text(
        GAME_WIDTH / 2,
        160,
        options.length > 0
          ? 'Choose one of your Twinkle & Thread wearables and see it on your unicorn straight away.'
          : 'You do not own a Twinkle & Thread wearable yet. Browse the shop to find one you like.',
        {
          color: '#806985',
          fontFamily: UI_FONT,
          fontSize: '16px',
          fontStyle: 'bold',
          align: 'center',
          wordWrap: { width: 760 },
        },
      )
      .setOrigin(0.5)
      .setScrollFactor(0);
    this.overlay.add([title, note]);

    fittingPortrait(this, this.overlay, options.length ? 305 : 640);
    options.forEach((option, index) => {
      const column = index % 2;
      const row = Math.floor(index / 2);
      const x = 638 + column * 347;
      const y = 292 + row * 162;
      const card = this.add.graphics().setScrollFactor(0);
      card.fillStyle(0x4b3045, 0.1);
      card.fillRoundedRect(x - 165 + 5, y - 74 + 5, 330, 148, 18);
      card.fillStyle(option.isEquipped ? 0xfff0cf : 0xfffbef, 1);
      card.lineStyle(3, option.isEquipped ? 0xb7834e : 0xd3a0ae, 0.9);
      card.fillRoundedRect(x - 165, y - 74, 330, 148, 18);
      card.strokeRoundedRect(x - 165, y - 74, 330, 148, 18);

      const icon = shopIllustration(this, option.itemId, x - 121, y - 5, 70);
      const name = this.add
        .text(x - 82, y - 49, option.name, {
          color: '#5b4662',
          fontFamily: UI_FONT,
          fontSize: '16px',
          fontStyle: 'bold',
          wordWrap: { width: 237 },
        })
        .setOrigin(0, 0.5)
        .setScrollFactor(0);
      const description = this.add
        .text(x - 82, y - 9, option.description, {
          color: '#806985',
          fontFamily: UI_FONT,
          fontSize: '13px',
          wordWrap: { width: 237 },
        })
        .setOrigin(0, 0.5)
        .setScrollFactor(0);
      this.overlay?.add([card, icon, name, description]);
      this.createOverlayButton(
        x + 38,
        y + 45,
        option.isEquipped ? 'Wearing ✓' : 'Wear it',
        () => this.equipThreadWearable(option.itemId),
        !option.isEquipped,
        195,
        44,
      );
    });

    if (this.threadWardrobeFeedback) {
      const feedback = this.add
        .text(GAME_WIDTH / 2, 565, this.threadWardrobeFeedback, {
          color: '#704d61',
          fontFamily: UI_FONT,
          fontSize: '16px',
          fontStyle: 'bold',
          align: 'center',
          wordWrap: { width: 760 },
        })
        .setOrigin(0.5)
        .setScrollFactor(0);
      this.overlay.add(feedback);
    }

    this.createOverlayButton(
      GAME_WIDTH / 2 - 150,
      650,
      'Remove accessory',
      () => this.removeThreadWearable(),
      true,
      250,
      46,
    );
    this.createOverlayButton(
      GAME_WIDTH / 2 + 150,
      650,
      'Back to the boutique',
      () => this.closeOverlay(),
      true,
      250,
      46,
    );
  }

  private equipThreadWearable(itemId: ItemId): void {
    const result = new TwinkleWardrobeService(getBrowserSaveService()).equip(itemId);
    if (result.status === 'equipped') {
      this.threadWardrobeFeedback = `${result.option.name} is now on your unicorn.`;
      this.runtime?.refreshPlayerAppearance();
    } else if (result.status === 'persistence-failed') {
      this.threadWardrobeFeedback = 'That change did not save. Please try again.';
    } else {
      this.threadWardrobeFeedback = 'That wearable is not available in your wardrobe yet.';
    }
    this.openThreadWardrobe();
  }

  private removeThreadWearable(): void {
    const result = new TwinkleWardrobeService(getBrowserSaveService()).removeAccessory();
    if (result.status === 'removed') {
      this.threadWardrobeFeedback = 'Accessory removed.';
      this.runtime?.refreshPlayerAppearance();
    } else {
      this.threadWardrobeFeedback = 'That change did not save. Please try again.';
    }
    this.openThreadWardrobe();
  }

  private openThreadShopkeeperConversation(): void {
    getWorldConversationPresenter().startChoice(
      this,
      'resident:velvet',
      'Velvet',
      'Velvet gives the nearest display a tiny adjustment. “Looking for something special?”',
      [
        { id: 'shop', label: 'Shop' },
        {
          id: 'talk',
          label: 'Talk about something else',
          followUpMessage:
            'I change the displays whenever the light changes. A ribbon can look completely different in morning sunshine than it does under evening lanterns.',
        },
      ],
      {
        onChoice: (choiceId) => {
          if (choiceId === 'shop') {
            this.time.delayedCall(0, () => this.openThreadShop());
          }
        },
      },
    );
  }

  private openThreadShop(
    initialSection: 'accessories' | 'decorations' = this.threadShopSection,
  ): void {
    this.threadShopSection = initialSection;
    const stock = new ShopService(getBrowserSaveService()).listStock();
    const visibleStock = stock.filter(({ definition }) =>
      initialSection === 'accessories'
        ? definition.category === 'accessory'
        : definition.category === 'decoration',
    );

    this.openOverlay();
    if (!this.overlay) {
      return;
    }

    const title = this.add
      .text(GAME_WIDTH / 2, 126, 'Velvet’s Twinkle & Thread', {
        color: '#563f63',
        fontFamily: UI_FONT,
        fontSize: '28px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setName('twinkle-shop-title')
      .setScrollFactor(0);
    const note = this.add
      .text(
        GAME_WIDTH / 2,
        158,
        'Wearables stay in your collection. You can buy more than one of each decoration.',
        {
          color: '#806985',
          fontFamily: UI_FONT,
          fontSize: '16px',
          fontStyle: 'bold',
        },
      )
      .setOrigin(0.5)
      .setScrollFactor(0);
    this.overlay.add([title, note]);

    const sections = [
      { id: 'accessories' as const, label: 'Wearables' },
      { id: 'decorations' as const, label: 'Cottage décor' },
    ];
    sections.forEach((tab, index) => {
      const x = 500 + index * 280;
      const selected = tab.id === initialSection;
      const surface = this.add.graphics().setScrollFactor(0);
      surface.fillStyle(0x4b3045, 0.12);
      surface.fillRoundedRect(x - 112 + 4, 188 + 4, 224, 52, 18);
      surface.fillStyle(selected ? 0xf3d9a4 : 0xead4ee, 1);
      surface.lineStyle(3, selected ? 0xb7834e : 0xb486a8, 0.95);
      surface.fillRoundedRect(x - 112, 188, 224, 52, 18);
      surface.strokeRoundedRect(x - 112, 188, 224, 52, 18);

      const hit = this.add
        .rectangle(x, 214, 234, 64, 0xffffff, 0.001)
        .setAlpha(0.001)
        .setInteractive({ useHandCursor: true })
        .setScrollFactor(0);
      const count = stock.filter(({ definition }) =>
        tab.id === 'accessories'
          ? definition.category === 'accessory'
          : definition.category === 'decoration',
      ).length;
      const label = this.add
        .text(x + 19, 214, `${tab.label}  ${count}`, {
          color: selected ? '#5c361c' : '#532750',
          fontFamily: UI_FONT,
          fontSize: '16px',
          fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setScrollFactor(0);
      hit.on('pointerdown', () => this.openThreadShop(tab.id));
      this.overlay?.add([
        surface,
        shopIllustration(
          this,
          tab.id === 'accessories' ? 'item:starlight-bow' : 'item:starlight-lamp',
          x - 82,
          213,
          36,
        ),
        hit,
        label,
      ]);
    });

    visibleStock.forEach((item, index) => {
      if (!this.overlay) return;
      const status = !item.isUnlocked
        ? (item.unlockHint ?? 'Locked')
        : item.isUniqueOwned
          ? 'Owned ✓'
          : item.definition.category === 'decoration' && item.ownedQuantity > 0
            ? `Owned: ${item.ownedQuantity}`
            : item.definition.category === 'accessory'
              ? 'Wearable'
              : 'Cottage décor';
      const description = item.definition.description ?? '';
      const button = shopCard(this, this.overlay, {
        item: item.definition.id,
        title: item.definition.name,
        detail: !item.isUnlocked
          ? status
          : item.isUniqueOwned || item.ownedQuantity
            ? `${status} · ${description}`
            : description,
        index,
        count: visibleStock.length,
        boutique: true,
        locked: !item.isUnlocked,
      });
      this.createOverlayButton(
        button.x,
        button.y,
        !item.isUnlocked
          ? 'Locked'
          : item.isUniqueOwned
            ? 'Yours'
            : `Buy • ${formatShimmers(item.price)}`,
        () => this.buyThreadItem(item.definition.id),
        item.isUnlocked && !item.isUniqueOwned,
        236,
        46,
      );
    });

    if (this.threadShopFeedback) {
      const feedback = this.add
        .text(GAME_WIDTH / 2, 610, this.threadShopFeedback, {
          color: '#704d61',
          fontFamily: UI_FONT,
          fontSize: '16px',
          fontStyle: 'bold',
          align: 'center',
          wordWrap: { width: 760 },
        })
        .setOrigin(0.5)
        .setScrollFactor(0);
      this.overlay.add(feedback);
    }

    this.createOverlayButton(
      GAME_WIDTH / 2,
      660,
      'Back to the boutique',
      () => this.closeOverlay(),
      true,
      250,
      46,
    );
  }

  private buyThreadItem(itemId: ItemId): void {
    if (!this.purchaseGuard.tryBegin(itemId, this.time.now)) {
      return;
    }

    const result = new ShopService(getBrowserSaveService()).purchase(itemId);
    if (result.type === 'purchased') {
      this.threadShopFeedback =
        result.ownedQuantity === 1
          ? `✨ ${result.item.name} added to your collection. ${formatShimmers(result.balance)} left.`
          : `✨ Another ${result.item.name} added. You now own ${result.ownedQuantity}. ${formatShimmers(result.balance)} left.`;
      if (!isReducedMotionEnabled()) this.cameras.main.flash(90, 255, 236, 190, false);
    } else if (result.type === 'insufficient-funds') {
      this.threadShopFeedback = `You need ${formatShimmers(result.shortfall, 'more')} for ${result.item.name}.`;
    } else if (result.type === 'locked') {
      this.threadShopFeedback = result.unlockHint;
    } else if (result.type === 'persistence-failed') {
      this.threadShopFeedback = 'That did not save, so no Shimmer was spent. Please try again.';
    } else {
      this.threadShopFeedback = `${result.item.name} is already yours.`;
    }

    this.refreshBalance();
    this.openThreadShop(this.threadShopSection);
  }

  private showThreadProgress(): void {
    const stock = new ShopService(getBrowserSaveService()).listStock();
    const nextLocked = stock.find(({ isUnlocked }) => !isUnlocked);
    this.showFeedback(
      nextLocked
        ? `Next locked treasure: ${nextLocked.definition.name}. ${
            nextLocked.unlockHint ?? 'Keep exploring to reveal it.'
          }`
        : 'Every current Twinkle & Thread treasure is unlocked. The shelves are ready for whatever you discover next.',
      getVillageInteriorAnchor('accessory-shop', 'primary-feature').approach,
    );
  }

  private refreshBalance(): void {
    const balance = new ShimmerEconomyService(getBrowserSaveService()).getBalance();
    this.balanceText?.setText(`✨ ${formatShimmers(balance)}`);
  }

  private showFeedback(message: string, anchor: { x: number; y: number }): void {
    getWorldFeedbackPresenter(this).showReaction(message, anchor, 3600);
  }

  private handleEscape(): void {
    if (this.overlay) {
      this.closeOverlay();
    }
  }

  private leaveInterior(): void {
    if (this.closing) {
      return;
    }
    this.closing = true;
    this.closeStoryLibrary();
    this.closeOverlay();
    this.scene.start(this.returnScene);
  }

  private shutdownInterior(): void {
    this.homeVisit = null;
    this.data.remove(EXPLORATION_LOCATION_TITLE_DATA);
    this.input.keyboard?.off('keydown-ESC', this.handleEscape, this);
    this.timeUnsubscribe?.();
    this.timeUnsubscribe = null;
    this.closeStoryLibrary();
    this.closeOverlay();
    getSceneInteractionRegistry(this).clearOwner(INTERIOR_INTERACTION_OWNER);
    getVillageInteriorOccupancyService().leave(this.interiorId);
    this.runtime?.destroy();
    this.runtime = null;
    this.occupant = null;
    this.occupantResidentId = null;
    this.balanceText = null;
    this.purchaseGuard.reset();
  }
}
