import Phaser from 'phaser';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import { createWalkInDoorTargets } from '../interaction/createWalkInDoorTargets';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { launchMiniGame } from '../minigames/MiniGameLauncher';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import { getBrowserSaveService } from '../save/browserSaveService';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import { createStarlightArcadeArt } from '../world/StarlightArcadeArt';
import {
  type ArcadeCabinet,
  STARLIGHT_ARCADE_CABINETS,
  STARLIGHT_ARCADE_EXIT,
  STARLIGHT_ARCADE_MAP,
} from '../world/StarlightArcadeMap';
import { STARLIGHT_BEACH_LOCATION_ID } from '../world/StarlightBeachMap';
import { defineSceneContract } from './SceneCompositionContract';
import { bindSceneLifecycle } from './SceneLifecycleScope';
import { WalkableInteriorRuntime } from './WalkableInteriorRuntime';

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
  testTags: ['continue', 'click-navigation', 'mini-game'],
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

  public create(): void {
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
    const leave = () => this.scene.start('StarlightBeachScene', { fromArcade: true });
    createStarlightArcadeArt(this);
    this.runtime = new WalkableInteriorRuntime(this, {
      playerTextureKey: 'player-unicorn-starlight-arcade',
      map: STARLIGHT_ARCADE_MAP,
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
        directArea: { width: 210, height: 191, offsetY: -136 },
        result: { type: 'callback' as const, activate: () => void this.play(cabinet) },
      })),
    ]);
  }

  public update(time: number): void {
    this.runtime?.update(time);
  }

  private async play(cabinet: ArcadeCabinet): Promise<void> {
    if (this.launching) return;
    this.launching = true;
    try {
      await launchMiniGame(this, {
        gameId: cabinet.gameId,
        source: 'arcade',
        ...('variantId' in cabinet ? { variantId: cabinet.variantId } : {}),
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
