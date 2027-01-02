import Phaser from 'phaser';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import { getWorldConversationPresenter } from '../dialogue/WorldConversationPresenter';
import { getChampionUnicartStyle } from '../economy/ChampionshipVillageShopService';
import { createWalkInDoorTargets } from '../interaction/createWalkInDoorTargets';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import { R6_SUPPORTING_RESIDENTS } from '../population/R6SupportingResidentContent';
import { canBoardGrandFinalExpress } from '../racing/GrandFinalProgression';
import { getBrowserSaveService } from '../save/browserSaveService';
import { ChampionshipVillageShopPanel } from '../ui/ChampionshipVillageShopPanel';
import { EXPLORATION_LOCATION_TITLE_DATA } from '../ui/ExplorationShellConfig';
import { GRAND_FINAL_VENUE_LOCATION_ID } from '../world/GrandFinalLocation';
import { createGrandFinalRoomArt, drawDisplayKart } from '../world/GrandFinalRoomArt';
import {
  GRAND_FINAL_ROOM_EXHIBIT,
  GRAND_FINAL_ROOM_EXIT,
  GRAND_FINAL_ROOM_MAP,
  GRAND_FINAL_ROOM_RESIDENT,
  GRAND_FINAL_ROOMS,
  type GrandFinalRoomId,
  getGrandFinalRoomContent,
  isGrandFinalRoomId,
} from '../world/GrandFinalRooms';
import { defineSceneContract } from './SceneCompositionContract';
import { bindSceneLifecycle } from './SceneLifecycleScope';
import { createVillageInteriorResidentPresentation } from './VillageInteriorResidentPresentation';
import { WalkableInteriorRuntime } from './WalkableInteriorRuntime';

export const GRAND_FINAL_ROOM_CONTRACT = defineSceneContract({
  key: 'GrandFinalRoomScene',
  category: 'interior',
  loadBoundary: 'on-demand',
  audioContext: 'world',
  persistence: 'profile',
  spawnReturn: 'return-payload',
  shell: 'exploration',
  interaction: 'world-coordinator',
  responsive: 'touch-adaptive',
  teardown: 'scene-lifecycle-scope',
  testTags: ['grand-final-travel', 'continue', 'click-navigation', 'dialogue'],
});

const OWNER = 'grand-final-room';

export class GrandFinalRoomScene extends Phaser.Scene {
  private runtime: WalkableInteriorRuntime | null = null;

  public constructor() {
    super(GRAND_FINAL_ROOM_CONTRACT.key);
  }

  public preload(): void {
    preloadPaintedUnicornArt(this);
  }

  public create(data: { roomId?: GrandFinalRoomId } = {}): void {
    const { roomId } = data;
    const saves = getBrowserSaveService();
    const loaded = saves.loadWithResult({ repairStorage: false });
    if (
      loaded.status !== 'loaded' ||
      loaded.save.profile.currentLocationId !== GRAND_FINAL_VENUE_LOCATION_ID ||
      !canBoardGrandFinalExpress(loaded.save)
    ) {
      this.scene.start('TitleScene');
      return;
    }
    if (!isGrandFinalRoomId(roomId)) {
      this.scene.start('GrandFinalVenueScene');
      return;
    }

    const scope = bindSceneLifecycle(this.events);
    const room = GRAND_FINAL_ROOMS[roomId];
    const content = getGrandFinalRoomContent(roomId, loaded.save);
    this.data.set(EXPLORATION_LOCATION_TITLE_DATA, room.title);
    const resident = R6_SUPPORTING_RESIDENTS.find(({ id }) => id === room.residentId);
    if (!resident) throw new Error(`Missing resident for ${room.title}`);
    const audio = getVerticalSliceAudio();
    const registry = getSceneInteractionRegistry(this);
    const leave = () => this.scene.start('GrandFinalVenueScene', { fromRoom: roomId });
    const championUnicart = getChampionUnicartStyle(loaded.save);
    const displayedKart = createGrandFinalRoomArt(this, roomId, championUnicart);
    const shopId = roomId === 'cafe' || (roomId === 'showroom' && championUnicart) ? roomId : null;
    const shop = shopId
      ? new ChampionshipVillageShopPanel(this, saves, (style) => {
          if (displayedKart) drawDisplayKart(displayedKart, style);
        })
      : null;
    createVillageInteriorResidentPresentation(this, resident, {
      ...GRAND_FINAL_ROOM_RESIDENT,
      displaySize: { width: 140, height: 106 },
      ...(roomId === 'cafe' ? { accessories: ['chef-hat', 'apron'] as const } : {}),
    });

    this.runtime = new WalkableInteriorRuntime(this, {
      playerTextureKey: 'player-unicorn-grand-final-room',
      map: GRAND_FINAL_ROOM_MAP,
      colliderNamePrefix: OWNER,
      onBack: leave,
    });
    this.runtime.create();
    audio.enterScene(this.scene.key);
    scope.own(() => {
      registry.clearOwner(OWNER);
      shop?.close();
      this.runtime?.destroy();
      this.runtime = null;
      audio.leaveScene(this.scene.key);
    });

    registry.replaceOwnerTargets(OWNER, [
      ...createWalkInDoorTargets(
        'interaction:grand-final-room-exit',
        'Exit to Championship Village',
        'Exit',
        GRAND_FINAL_ROOM_EXIT,
        { width: 146, height: 66, offsetY: -16 },
        leave,
        'down',
      ),
      {
        id: 'interaction:grand-final-room-exhibit',
        label: room.exhibit,
        actionKind: 'inspect',
        actionLabel: 'Look',
        position: GRAND_FINAL_ROOM_EXHIBIT,
        directArea: { width: 408, height: 110, offsetY: -83 },
        approachPosition: GRAND_FINAL_ROOM_EXHIBIT,
        interactionRadius: 90,
        result: {
          type: 'callback',
          activate: () =>
            getWorldConversationPresenter().startShort(
              this,
              resident.id,
              resident.name,
              content.inspect,
            ),
        },
      },
      {
        id: 'interaction:grand-final-room-resident',
        label: resident.name,
        actionKind: shopId === 'showroom' ? 'decorate' : 'talk',
        actionLabel: shopId === 'showroom' ? 'Customise' : 'Talk',
        position: GRAND_FINAL_ROOM_RESIDENT,
        approachPosition: { x: GRAND_FINAL_ROOM_RESIDENT.x, y: GRAND_FINAL_ROOM_RESIDENT.y + 69 },
        ...(shopId ? { directArea: { width: 184, height: 153, offsetY: -49 } } : {}),
        interactionRadius: 104,
        result: {
          type: 'callback',
          activate: () => {
            if (shopId === 'cafe' && shop) {
              getWorldConversationPresenter().startChoice(
                this,
                resident.id,
                resident.name,
                content.greet,
                [
                  { id: 'later', label: 'Maybe later' },
                  { id: 'browse', label: 'Browse treats' },
                ],
                {
                  onChoice: (choice) => {
                    if (choice === 'browse' && this.scene.isActive()) shop.open('cafe');
                  },
                },
              );
            } else if (shopId && shop) shop.open(shopId);
            else
              getWorldConversationPresenter().startShort(
                this,
                resident.id,
                resident.name,
                content.greet,
              );
          },
        },
      },
    ]);
  }

  public update(time: number): void {
    this.runtime?.update(time);
  }
}
