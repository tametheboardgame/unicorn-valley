import Phaser from 'phaser';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import { getBrowserQuestEngine } from '../quests/browserQuestEngine';
import { getBrowserSaveService } from '../save/browserSaveService';
import { MeadowWindmillStoryService } from '../story/MeadowWindmillStoryService';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import { setRainbowMeadowPlayerSpawn } from '../world/RainbowMeadowMap';
import { createLookoutArt } from '../world/WindmillLookoutArt';
import { LOOKOUT_MAP, LOOKOUT_RETURN, LOOKOUT_STOPS } from '../world/WindmillLookoutMap';
import { bindSceneLifecycle } from './SceneLifecycleScope';
import { WalkableInteriorRuntime } from './WalkableInteriorRuntime';

export class WindmillLookoutScene extends Phaser.Scene {
  private runtime: WalkableInteriorRuntime | null = null;
  public constructor() {
    super('WindmillLookoutScene');
  }
  public preload(): void {
    preloadPaintedUnicornArt(this);
  }
  public create(): void {
    const story = new MeadowWindmillStoryService(getBrowserSaveService(), getBrowserQuestEngine());
    const art = createLookoutArt(this, story.isStoryComplete());
    let leaving = false;
    const leave = () => {
      if (leaving) return;
      leaving = true;
      setRainbowMeadowPlayerSpawn(LOOKOUT_RETURN);
      this.scene.start('RainbowMeadowScene');
    };
    this.runtime = new WalkableInteriorRuntime(this, {
      playerTextureKey: 'player-unicorn-windmill-lookout',
      playerPresentationScale: 1.25,
      map: LOOKOUT_MAP,
      colliderNamePrefix: 'windmill-lookout-collider',
      onBack: leave,
    });
    this.runtime.create();
    const registry = getSceneInteractionRegistry(this);
    const react = (id: (typeof LOOKOUT_STOPS)[number]['id']) => {
      const feedback = getWorldFeedbackPresenter(this);
      switch (id) {
        case 'lookout-exit':
          return leave();
        case 'sky-glint': {
          const first = story.discoverSkyGlint();
          art.reveal();
          if (!first)
            feedback.showGuidance(
              story.isStoryComplete()
                ? 'Your Sky Pennant matches the golden trail from Rainbow Pond!'
                : 'A trail of flowers! Look for the wind ribbon beside the mill.',
            );
          return;
        }
        case 'view':
          return feedback.showGuidance(
            'Rainbow Pond is on the left. Can you spot the flash by the flowers on the right?',
          );
        case 'chimes':
          art.ring();
          return feedback.showReaction('Tap again for another sound!', { x: 325, y: 262 });
      }
    };
    registry.replaceOwnerTargets(
      'local-interactions',
      LOOKOUT_STOPS.map((stop) => ({
        ...stop,
        id: 'interaction:windmill-' + stop.id,
        actionKind: stop.id === 'lookout-exit' ? 'enter' : 'inspect',
        ...(stop.id === 'lookout-exit' && {
          position: { x: 640, y: 576 },
          directArea: { width: 254, height: 106, offsetY: 34 },
          activationMode: 'walk-through' as const,
          doorDirection: 'down' as const,
          interactionRadius: 34,
          worldAffordance: false,
        }),
        result: { type: 'callback', activate: () => react(stop.id) },
      })),
    );
    bindSceneLifecycle(this.events).own(() => {
      registry.clearOwner('local-interactions');
      this.runtime?.destroy();
      this.runtime = null;
    });
  }
  public update(time: number): void {
    this.runtime?.update(time);
  }
}
