import Phaser from 'phaser';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import { getWorldConversationPresenter } from '../dialogue/WorldConversationPresenter';
import { CLICK_NAVIGATION_MAP_DATA_KEY } from '../input/ClickNavigationSceneClassification';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import { R6_SUPPORTING_RESIDENTS } from '../population/R6SupportingResidentContent';
import { canBoardGrandFinalExpress } from '../racing/GrandFinalProgression';
import { getBrowserSaveService } from '../save/browserSaveService';
import { GRAND_FINAL_VENUE_LOCATION_ID } from '../world/GrandFinalLocation';
import { createGrandFinalRoomArt } from '../world/GrandFinalRoomArt';
import {
  createGrandFinalDoorTargets,
  getClubhouseGreeting,
  GRAND_FINAL_ROOM_EXHIBIT,
  GRAND_FINAL_ROOM_EXIT,
  GRAND_FINAL_ROOM_MAP,
  GRAND_FINAL_ROOM_RESIDENT,
  GRAND_FINAL_ROOMS,
  isGrandFinalRoomId,
  type GrandFinalRoomId,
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
  persistence: 'none',
  spawnReturn: 'return-payload',
  shell: 'exploration',
  interaction: 'world-coordinator',
  responsive: 'touch-adaptive',
  teardown: 'scene-lifecycle-scope',
  testTags: ['grand-final-travel', 'continue', 'click-navigation', 'dialogue'],
});

const OWNER = 'grand-final-room';
const AUDIO_KEY = 'CrystalBrookScene';
const WAYFINDING =
  'The stadium is north, past the big gold trophy. The Return Express is south, at the station.';
const CUP_DISPLAY =
  'Four Cups, four places: Rainbow Meadow, Crystal Brook, Whispering Woods and Starlight Beach. Finish all sixteen events to ride the Express.';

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
    const loaded = getBrowserSaveService().loadWithResult({ repairStorage: false });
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
    const resident = R6_SUPPORTING_RESIDENTS.find(({ id }) => id === room.residentId);
    if (!resident) throw new Error(`Missing resident for ${room.title}`);
    const audio = getVerticalSliceAudio();
    const registry = getSceneInteractionRegistry(this);
    const leave = () => this.scene.start('GrandFinalVenueScene', { fromRoom: roomId });
    this.data.set(CLICK_NAVIGATION_MAP_DATA_KEY, GRAND_FINAL_ROOM_MAP);
    createGrandFinalRoomArt(this, roomId);
    createVillageInteriorResidentPresentation(this, resident, {
      ...GRAND_FINAL_ROOM_RESIDENT,
      displaySize: { width: 140, height: 106 },
    });

    this.runtime = new WalkableInteriorRuntime(this, {
      playerTextureKey: 'player-unicorn-grand-final-room',
      map: GRAND_FINAL_ROOM_MAP,
      colliderNamePrefix: OWNER,
      onBack: leave,
    });
    this.runtime.create();
    audio.enterScene(AUDIO_KEY);
    scope.own(() => {
      registry.clearOwner(OWNER);
      this.runtime?.destroy();
      this.runtime = null;
      audio.leaveScene(AUDIO_KEY);
    });

    registry.replaceOwnerTargets(OWNER, [
      ...createGrandFinalDoorTargets(
        'interaction:grand-final-room-exit',
        'Exit to Championship Village',
        'Exit',
        GRAND_FINAL_ROOM_EXIT,
        { width: 146, height: 66, offsetY: -16 },
        leave,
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
              roomId === 'welcome' ? WAYFINDING : CUP_DISPLAY,
            ),
        },
      },
      {
        id: 'interaction:grand-final-room-resident',
        label: resident.name,
        actionKind: 'talk',
        actionLabel: 'Talk',
        position: GRAND_FINAL_ROOM_RESIDENT,
        approachPosition: { x: GRAND_FINAL_ROOM_RESIDENT.x, y: GRAND_FINAL_ROOM_RESIDENT.y + 69 },
        interactionRadius: 104,
        result: {
          type: 'callback',
          activate: () =>
            getWorldConversationPresenter().startShort(
              this,
              resident.id,
              resident.name,
              roomId === 'welcome'
                ? `Welcome to the village! ${WAYFINDING}`
                : getClubhouseGreeting(loaded.save),
            ),
        },
      },
    ]);
  }

  public update(time: number): void {
    this.runtime?.update(time);
  }
}
