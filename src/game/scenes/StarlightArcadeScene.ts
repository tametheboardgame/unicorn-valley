import { crossingProgress } from '../../content/valleyCritters';
import { drawCrossingCabinet, loadCrossingArt } from '../activities/CritterCrossingArt';

export { CritterCrossingScene } from '../activities/CritterCrossingScene';

import Phaser from 'phaser';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import { getWorldConversationPresenter } from '../dialogue/WorldConversationPresenter';
import { formatArcadeTicketBalance } from '../economy/ArcadeTicketBalance';
import { StarlightArcadeService } from '../economy/StarlightArcadeService';
import { createWalkInDoorTargets } from '../interaction/createWalkInDoorTargets';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { launchMiniGame } from '../minigames/MiniGameLauncher';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import { R6_SUPPORTING_RESIDENTS, STARLING } from '../population/R6SupportingResidentContent';
import { getBrowserSaveService } from '../save/browserSaveService';
import {
  EXPLORATION_ARCADE_TICKET_BALANCE_DATA,
  EXPLORATION_LOCATION_TITLE_DATA,
} from '../ui/ExplorationShellConfig';
import { StarlightPrizeCounter } from '../ui/StarlightPrizeCounter';
import { StarlightVending } from '../ui/StarlightVending';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import { createStarlightArcadeArt, createStarlightGolfArt } from '../world/StarlightArcadeArt';
import {
  type ArcadeFloor,
  arcadeLanding,
  arcadeVendingApproach,
  STARLIGHT_ARCADE_CABINETS,
  STARLIGHT_ARCADE_EXIT,
  STARLIGHT_ARCADE_MAP,
  STARLIGHT_ARCADE_STAIRS,
  STARLIGHT_ARCADE_UPPER_MAP,
  STARLIGHT_ARCADE_VENDING,
  STARLIGHT_ARCADE_VISITORS,
  STARLIGHT_GOLF_HOLES,
  STARLIGHT_GOLF_VISITORS,
  STARLIGHT_PRIZE_COUNTER,
} from '../world/StarlightArcadeMap';
import {
  STARLIGHT_PLAYER_TEXTURE_KEY,
  setStarlightBeachPlayerSpawn,
} from '../world/StarlightBeachLocation';
import { BEACH_ARCADE_DOOR, STARLIGHT_BEACH_LOCATION_ID } from '../world/StarlightBeachMap';
import { defineSceneContract } from './SceneCompositionContract';
import { bindSceneLifecycle } from './SceneLifecycleScope';
import { createVillageInteriorResidentPresentation } from './VillageInteriorResidentPresentation';
import { WalkableInteriorRuntime } from './WalkableInteriorRuntime';

export { CloudClawScene } from '../activities/CloudClawScene';
export { LanternDartsScene } from '../activities/LanternDartsScene';
export { MoonlightMazeScene } from '../activities/MoonlightMazeScene';
export { PearlPitchScene } from '../activities/PearlPitchScene';
export { PierPuckScene } from '../activities/PierPuckScene';
export { PierPulseScene } from '../activities/PierPulseScene';
export { StarlightReelsScene } from '../activities/StarlightReelsScene';
export { TidepoolBilliardsScene } from '../activities/TidepoolBilliardsScene';

export const STARLIGHT_ARCADE_CONTRACT = defineSceneContract({
  key: 'StarlightArcadeScene',
  category: 'interior',
  loadBoundary: 'on-demand',
  audioContext: 'world',
  persistence: 'none',
  spawnReturn: 'return-payload',
  shell: 'exploration',
  interaction: 'world-coordinator',
  responsive: 'touch-adaptive',
  teardown: 'scene-lifecycle-scope',
  testTags: ['continue', 'click-navigation', 'mini-game', 'dialogue'],
});

const OWNER = 'starlight-arcade';

export class StarlightArcadeScene extends Phaser.Scene {
  private runtime: WalkableInteriorRuntime | null = null;
  private launching = false;

  public constructor() {
    super(STARLIGHT_ARCADE_CONTRACT.key);
  }

  public preload(): void {
    preloadPaintedUnicornArt(this);
    loadCrossingArt(this);
  }

  public create(data: { floor?: ArcadeFloor; throughStairs?: boolean } = {}): void {
    const saveService = getBrowserSaveService();
    const loaded = saveService.loadWithResult({ repairStorage: false });
    if (
      loaded.status !== 'loaded' ||
      loaded.save.profile.currentLocationId !== STARLIGHT_BEACH_LOCATION_ID
    ) {
      this.scene.start('TitleScene');
      return;
    }
    this.launching = false;
    const scope = bindSceneLifecycle(this.events);
    const registry = getSceneInteractionRegistry(this);
    const audio = getVerticalSliceAudio();
    const floor = data.floor === 'upper' ? 'upper' : 'ground';
    const map = floor === 'upper' ? STARLIGHT_ARCADE_UPPER_MAP : STARLIGHT_ARCADE_MAP;
    const takeStairs = () =>
      this.scene.restart({
        floor: floor === 'upper' ? 'ground' : 'upper',
        throughStairs: true,
      });
    this.data.set(
      EXPLORATION_LOCATION_TITLE_DATA,
      floor === 'upper' ? 'Moonbeam Mini Golf' : 'Starlight Arcade',
    );
    const refreshTickets = () => {
      this.data.set(
        EXPLORATION_ARCADE_TICKET_BALANCE_DATA,
        formatArcadeTicketBalance(saveService.load()),
      );
    };
    this.data.set(EXPLORATION_ARCADE_TICKET_BALANCE_DATA, formatArcadeTicketBalance(loaded.save));
    this.events.on(Phaser.Scenes.Events.RESUME, refreshTickets);
    const stairs = createWalkInDoorTargets(
      `interaction:starlight-arcade:${floor}:stairs`,
      floor === 'upper' ? 'Stairs' : 'Moonbeam Mini Golf',
      floor === 'upper' ? 'Go downstairs' : 'Go upstairs',
      STARLIGHT_ARCADE_STAIRS[floor],
      floor === 'upper'
        ? { width: 246, height: 100, offsetY: 35 }
        : { width: 264, height: 166, offsetY: -67 },
      takeStairs,
    );
    const leave = () => {
      // Phaser retains scene data across starts. Use the same arrival point as other Beach routes.
      setStarlightBeachPlayerSpawn(BEACH_ARCADE_DOOR.outside);
      this.scene.start('StarlightBeachScene');
    };
    this.runtime = new WalkableInteriorRuntime(this, {
      playerTextureKey: STARLIGHT_PLAYER_TEXTURE_KEY,
      map: data.throughStairs ? { ...map, playerSpawn: arcadeLanding(floor) } : map,
      colliderNamePrefix: OWNER,
      onBack: floor === 'upper' ? takeStairs : leave,
    });
    this.runtime.create();
    audio.enterScene(this.scene.key);
    scope.own(() => {
      this.events.off(Phaser.Scenes.Events.RESUME, refreshTickets);
      registry.clearOwner(OWNER);
      this.runtime?.destroy();
      this.runtime = null;
      audio.leaveScene(this.scene.key);
    });
    if (floor === 'upper') {
      createStarlightGolfArt(this);
      const conversations = getWorldConversationPresenter();
      const golfers = STARLIGHT_GOLF_VISITORS.map((visitor) => {
        const resident = R6_SUPPORTING_RESIDENTS.find(({ id }) => id === visitor.id);
        if (!resident) throw new Error(`Golf visitor is missing: ${visitor.id}`);
        return { visitor, resident };
      });
      const pending = [...golfers];
      const talkCounts = new Map<string, number>();
      // Match the established ground-floor loading policy. Do not paint
      // far-away unicorns until the camera approaches them.
      const loading = this.time.addEvent({
        delay: 100,
        loop: true,
        callback: () => {
          const view = this.cameras.main.worldView;
          const index = pending.findIndex(
            ({ visitor: { x, y } }) =>
              x >= view.left - 96 &&
              x <= view.right + 96 &&
              y >= view.top - 96 &&
              y <= view.bottom + 96,
          );
          if (index < 0) return;
          const [{ visitor, resident }] = pending.splice(index, 1);
          createVillageInteriorResidentPresentation(this, resident, {
            ...visitor,
            displaySize: { width: 104, height: 76 },
          });
          if (!pending.length) loading.remove();
        },
      });
      scope.own(() => loading.remove());
      registry.replaceOwnerTargets(OWNER, [
        ...stairs,
        ...STARLIGHT_GOLF_HOLES.map((hole) => {
          const direction = hole.side === 'left' ? 1 : -1;
          const position = { x: hole.x + direction * 342, y: hole.y };
          return {
            id: 'interaction:golf:' + hole.id,
            label: hole.title,
            actionLabel: 'Mini Golf',
            actionKind: 'start' as const,
            position,
            approachPosition: position,
            interactionRadius: 80,
            priority: 24,
            directArea: { width: 240, height: 165, offsetX: -direction * 115 },
            result: {
              type: 'callback' as const,
              activate: () => void this.play({ id: 'moonbeam-golf' }),
            },
          };
        }),
        ...golfers.map(({ visitor, resident }) => ({
          id: `interaction:starlight-golf:${visitor.id}`,
          label: resident.name,
          actionLabel: 'Talk',
          actionKind: 'talk' as const,
          position: visitor,
          approachPosition: visitor.approach,
          interactionRadius: 120,
          directArea: { width: 126, height: 112, offsetY: -32 },
          priority: 18,
          result: {
            type: 'callback' as const,
            activate: () => {
              const count = talkCounts.get(resident.id) ?? 0;
              const line = resident.talk.lines[count % resident.talk.lines.length];
              talkCounts.set(resident.id, count + 1);
              conversations.startShort(this, resident.id, resident.name, line);
            },
          },
        })),
      ]);
      return;
    }
    const arcade = new StarlightArcadeService(saveService);
    createStarlightArcadeArt(this);
    const rescue = crossingProgress(loaded.save);
    drawCrossingCabinet(this, rescue.remaining);
    const counter = new StarlightPrizeCounter(this, arcade, refreshTickets);
    const vending = new StarlightVending(this, arcade, refreshTickets);
    const conversations = getWorldConversationPresenter();
    const visitors = STARLIGHT_ARCADE_VISITORS.map((visitor) => {
      const resident = R6_SUPPORTING_RESIDENTS.find(({ id }) => id === visitor.id);
      if (!resident) throw new Error(`Arcade visitor is missing: ${visitor.id}`);
      return { visitor, resident };
    });
    const pendingResidents = [
      {
        resident: STARLING,
        ...STARLIGHT_PRIZE_COUNTER.attendant,
        displaySize: { width: 154, height: 113 },
      },
      ...visitors.map(({ visitor, resident }) => ({
        resident,
        ...visitor,
        displaySize: { width: 104, height: 76 },
      })),
    ];
    // Compose each painted resident only as the camera approaches their bay.
    const residentLoading = this.time.addEvent({
      delay: 100,
      loop: true,
      callback: () => {
        const view = this.cameras.main.worldView;
        const margin = 96;
        const index = pendingResidents.findIndex(
          ({ x, y }) =>
            x >= view.left - margin &&
            x <= view.right + margin &&
            y >= view.top - margin &&
            y <= view.bottom + margin,
        );
        if (index < 0) return;
        const [{ resident, ...presentation }] = pendingResidents.splice(index, 1);
        createVillageInteriorResidentPresentation(this, resident, presentation);
        if (pendingResidents.length === 0) residentLoading.remove();
      },
    });
    scope.own(() => counter.close());
    scope.own(() => vending.close());
    scope.own(() => residentLoading.remove());
    const talkToStarling = () =>
      conversations.startChoice(
        this,
        STARLING.id,
        STARLING.name,
        'Welcome to Starlight Arcade! What can I do for you?',
        [
          { id: 'prizes', label: 'Claim prizes' },
          {
            id: 'chat',
            label: 'Ask about the arcade',
            followUpMessage: STARLING.talk.lines[0],
          },
          { id: 'bye', label: 'Goodbye' },
        ],
        {
          onChoice: (choice) => {
            if (choice === 'prizes') counter.open();
          },
        },
      );
    registry.replaceOwnerTargets(OWNER, [
      ...stairs,
      ...createWalkInDoorTargets(
        'interaction:starlight-arcade-exit',
        'Exit to Starlight Pier',
        'Exit',
        STARLIGHT_ARCADE_EXIT,
        { width: 144, height: 66, offsetY: -15 },
        leave,
      ),
      ...STARLIGHT_ARCADE_CABINETS.map((cabinet) => ({
        id: `interaction:starlight-cabinet:${cabinet.id}`,
        label: cabinet.title,
        actionLabel: cabinet.id === 'critter-crossing' && !rescue.open ? 'Look' : 'Play',
        actionKind: 'start' as const,
        position: cabinet.approach,
        approachPosition: cabinet.approach,
        interactionRadius: 68,
        priority: 24,
        directArea: {
          width: cabinet.display.height > cabinet.display.width ? 180 : cabinet.display.width + 8,
          height: Math.max(166, cabinet.display.height + 37),
          offsetY: cabinet.display.y - cabinet.approach.y + 10,
        },
        result: {
          type: 'callback' as const,
          activate: () => void this.play(cabinet),
        },
      })),
      ...STARLIGHT_ARCADE_VENDING.map((machine) => {
        const approach = arcadeVendingApproach(machine);
        return {
          id: `interaction:starlight-vending:${machine.id}`,
          label: machine.title,
          actionLabel: 'Browse',
          actionKind: 'buy' as const,
          position: approach,
          approachPosition: approach,
          interactionRadius: 66,
          priority: 23,
          directArea: {
            width: machine.width + 8,
            height: machine.height + 10,
            offsetY: machine.y - approach.y,
          },
          result: {
            type: 'callback' as const,
            activate: () => vending.open(machine),
          },
        };
      }),
      {
        id: 'interaction:starlight-prize-counter:counter',
        label: STARLING.name,
        actionLabel: 'Talk',
        actionKind: 'talk',
        blocksMovement: false,
        position: STARLIGHT_PRIZE_COUNTER.approach,
        approachPosition: STARLIGHT_PRIZE_COUNTER.approach,
        interactionRadius: 68,
        priority: 24,
        directArea: { width: 344, height: 187, offsetY: -125 },
        result: { type: 'callback', activate: talkToStarling },
      },
      ...visitors.map(({ visitor, resident }) => ({
        id: `interaction:starlight-arcade:${visitor.id}`,
        label: resident.name,
        actionLabel: 'Talk',
        actionKind: 'talk' as const,
        position: visitor,
        approachPosition: visitor.approach,
        // Keep Talk range beyond the resident collision release distance (82px).
        // The old 62px interaction was impossible before the collision stopped us.
        interactionRadius: 120,
        directArea: { width: 126, height: 112, offsetY: -32 },
        priority: 18,
        result: {
          type: 'callback' as const,
          activate: () => conversations.startShort(this, resident.id, resident.name, visitor.line),
        },
      })),
    ]);
  }

  public update(time: number): void {
    this.runtime?.update(time);
  }

  private async play(
    cabinet: (typeof STARLIGHT_ARCADE_CABINETS)[number] | { id: 'moonbeam-golf' },
  ): Promise<void> {
    if (this.launching) return;
    if (cabinet.id === 'critter-crossing') {
      const { next } = crossingProgress(getBrowserSaveService().load());
      if (next) {
        getWorldFeedbackPresenter(this).showGuidance(
          'Bring all three friends home. Look for ' + next.name + ' in ' + next.area + '!',
        );
        return;
      }
    }
    this.launching = true;
    try {
      await launchMiniGame(this, {
        gameId: 'gameId' in cabinet ? cabinet.gameId : cabinet.id,
        variantId: 'variantId' in cabinet ? cabinet.variantId : undefined,
        source: 'world',
        worldContext: { locationId: STARLIGHT_BEACH_LOCATION_ID },
      });
    } catch {
      if (this.scene.isActive()) {
        getWorldFeedbackPresenter(this).showGuidance(
          'This cabinet could not start. Please try again.',
        );
      }
    } finally {
      this.launching = false;
    }
  }
}
