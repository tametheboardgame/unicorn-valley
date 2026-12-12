import Phaser from 'phaser';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import { getWorldConversationPresenter } from '../dialogue/WorldConversationPresenter';
import {
  getStarlightArcadeProgress,
  StarlightArcadeService,
} from '../economy/StarlightArcadeService';
import { createWalkInDoorTargets } from '../interaction/createWalkInDoorTargets';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { launchMiniGame } from '../minigames/MiniGameLauncher';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import { R6_SUPPORTING_RESIDENTS, STARLING } from '../population/R6SupportingResidentContent';
import { getBrowserSaveService } from '../save/browserSaveService';
import { EXPLORATION_LOCATION_TITLE_DATA } from '../ui/ExplorationShellConfig';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import { StarlightPrizeCounter } from '../ui/StarlightPrizeCounter';
import { createStarlightArcadeArt, createStarlightGolfArt } from '../world/StarlightArcadeArt';
import {
  type ArcadeFloor,
  type ArcadePassage,
  arcadeLanding,
  STARLIGHT_ARCADE_CABINETS,
  STARLIGHT_ARCADE_EXIT,
  STARLIGHT_ARCADE_GOLF_SIGN,
  STARLIGHT_ARCADE_MAP,
  STARLIGHT_ARCADE_PASSAGES,
  STARLIGHT_ARCADE_UPPER_MAP,
  STARLIGHT_ARCADE_VISITORS,
  STARLIGHT_PRIZE_COUNTER,
} from '../world/StarlightArcadeMap';
import { STARLIGHT_BEACH_LOCATION_ID } from '../world/StarlightBeachMap';
import { defineSceneContract } from './SceneCompositionContract';
import { bindSceneLifecycle } from './SceneLifecycleScope';
import { createVillageInteriorResidentPresentation } from './VillageInteriorResidentPresentation';
import { WalkableInteriorRuntime } from './WalkableInteriorRuntime';
export { PearlPitchScene } from '../activities/PearlPitchScene';
export { StarlightReelsScene } from '../activities/StarlightReelsScene';
export { CloudClawScene } from '../activities/CloudClawScene';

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
const AUDIO_KEY = 'CrystalBrookScene';

export class StarlightArcadeScene extends Phaser.Scene {
  private runtime: WalkableInteriorRuntime | null = null;
  private launching = false;

  public constructor() {
    super(STARLIGHT_ARCADE_CONTRACT.key);
  }

  public preload(): void {
    preloadPaintedUnicornArt(this);
  }

  public create(data: { floor?: ArcadeFloor; arrival?: ArcadePassage } = {}): void {
    const loaded = getBrowserSaveService().loadWithResult({ repairStorage: false });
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
    const arrival = data.arrival;
    const usePassage = (passage: ArcadePassage) =>
      this.scene.restart({ floor: floor === 'upper' ? 'ground' : 'upper', arrival: passage });
    this.data.set(
      EXPLORATION_LOCATION_TITLE_DATA,
      floor === 'upper' ? 'Moonbeam Mini Golf' : 'Starlight Arcade',
    );
    const floorTargets = this.passageTargets(floor, usePassage);
    const leave = () => this.scene.start('StarlightBeachScene', { fromArcade: true });
    this.runtime = new WalkableInteriorRuntime(this, {
      playerTextureKey: 'player-unicorn-starlight-arcade',
      map: arrival ? { ...map, playerSpawn: arcadeLanding(floor, arrival) } : map,
      colliderNamePrefix: OWNER,
      onBack: floor === 'upper' ? () => usePassage(arrival ?? 'stairs') : leave,
    });
    this.runtime.create();
    audio.enterScene(AUDIO_KEY);
    scope.own(() => {
      registry.clearOwner(OWNER);
      this.runtime?.destroy();
      this.runtime = null;
      audio.leaveScene(AUDIO_KEY);
    });
    if (floor === 'upper') {
      createStarlightGolfArt(this);
      registry.replaceOwnerTargets(OWNER, floorTargets);
      return;
    }
    const arcade = new StarlightArcadeService(getBrowserSaveService());
    const tally = createStarlightArcadeArt(this);
    const refreshTickets = () => {
      const save = arcade.read();
      tally.setText(
        save ? `${getStarlightArcadeProgress(save).tickets} arcade tickets` : 'Tickets unavailable',
      );
    };
    const counter = new StarlightPrizeCounter(this, arcade, refreshTickets);
    const conversations = getWorldConversationPresenter();
    createVillageInteriorResidentPresentation(this, STARLING, {
      ...STARLIGHT_PRIZE_COUNTER.attendant,
      displaySize: { width: 154, height: 113 },
    });
    const visitors = STARLIGHT_ARCADE_VISITORS.map((visitor) => {
      const resident = R6_SUPPORTING_RESIDENTS.find(({ id }) => id === visitor.id);
      if (!resident) throw new Error(`Arcade visitor is missing: ${visitor.id}`);
      return { visitor, resident };
    });
    for (const { visitor, resident } of visitors) {
      createVillageInteriorResidentPresentation(this, resident, {
        ...visitor,
        displaySize: { width: 104, height: 76 },
      });
    }
    refreshTickets();
    this.events.on(Phaser.Scenes.Events.RESUME, refreshTickets);
    scope.own(() => {
      this.events.off(Phaser.Scenes.Events.RESUME, refreshTickets);
      counter.close();
    });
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
      ...floorTargets,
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
        actionLabel: 'Play',
        actionKind: 'start' as const,
        position: cabinet.approach,
        approachPosition: cabinet.approach,
        interactionRadius: 68,
        priority: 24,
        directArea: { width: cabinet.display.width + 8, height: 191, offsetY: -136 },
        result: { type: 'callback' as const, activate: () => void this.play(cabinet.id) },
      })),
      ...[
        { id: 'counter', width: 344, height: 187, offsetY: -125 },
        {
          id: 'sign',
          width: 218,
          height: 44,
          offsetX: STARLIGHT_PRIZE_COUNTER.sign.x - STARLIGHT_PRIZE_COUNTER.approach.x,
          offsetY: STARLIGHT_PRIZE_COUNTER.sign.y - STARLIGHT_PRIZE_COUNTER.approach.y,
        },
      ].map(({ id, ...directArea }) => ({
        id: `interaction:starlight-prize-counter:${id}`,
        label: STARLING.name,
        actionLabel: 'Talk',
        actionKind: 'talk' as const,
        // Both targets lead to the same standing spot. The solid counter separates Starling.
        blocksMovement: false,
        position: STARLIGHT_PRIZE_COUNTER.approach,
        approachPosition: STARLIGHT_PRIZE_COUNTER.approach,
        interactionRadius: 68,
        priority: id === 'counter' ? 24 : 23,
        directArea,
        result: { type: 'callback' as const, activate: talkToStarling },
      })),
      ...visitors.map(({ visitor, resident }) => ({
        id: `interaction:starlight-arcade:${visitor.id}`,
        label: resident.name,
        actionLabel: 'Talk',
        actionKind: 'talk' as const,
        position: visitor,
        interactionRadius: 62,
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

  private passageTargets(
    floor: ArcadeFloor,
    usePassage: (passage: ArcadePassage) => void,
  ): InteractionTarget[] {
    const upstairs = floor === 'upper';
    const targets = (['stairs', 'lift'] as const).flatMap((passage) => {
      return createWalkInDoorTargets(
        `interaction:starlight-arcade:${floor}:${passage}`,
        passage === 'stairs' ? 'Stairs' : 'Lift',
        upstairs ? 'Go downstairs' : 'Go upstairs',
        STARLIGHT_ARCADE_PASSAGES[floor][passage],
        { width: 148, height: 104, offsetY: upstairs ? 6 : -5 },
        () => usePassage(passage),
      );
    });
    if (upstairs) return targets;
    const stairs = STARLIGHT_ARCADE_PASSAGES.ground.stairs;
    return [
      ...targets,
      {
        id: 'interaction:starlight-arcade:golf-sign',
        label: 'Mini Golf',
        actionLabel: 'Go upstairs',
        actionKind: 'enter',
        position: stairs,
        approachPosition: stairs,
        interactionRadius: 24,
        directArea: {
          width: 218,
          height: 44,
          offsetX: STARLIGHT_ARCADE_GOLF_SIGN.x - stairs.x,
          offsetY: STARLIGHT_ARCADE_GOLF_SIGN.y - stairs.y,
        },
        result: { type: 'callback', activate: () => usePassage('stairs') },
      },
    ];
  }

  private async play(gameId: (typeof STARLIGHT_ARCADE_CABINETS)[number]['id']): Promise<void> {
    if (this.launching) return;
    this.launching = true;
    try {
      await launchMiniGame(this, {
        gameId,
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
