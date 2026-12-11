import type Phaser from 'phaser';
import { getWorldConversationPresenter } from '../dialogue/WorldConversationPresenter';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import type { SaveService } from '../save/SaveService';
import { finishValleyLights, getValleyLightsProgress } from '../story/ValleyLightsProgress';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import { createCoreNpcSprite } from '../visual/CoreNpcProductionArt';
import {
  COTTAGE_SEMANTIC_ANCHOR_IDS,
  resolveCottageSemanticAnchor,
} from '../world/CottageSemanticAnchors';
import { resolvePipPresence } from '../world/CoreNpcPresenceService';
import { followUnicornNameTag } from '../ui/CharacterNameTag';
import { worldDepthForY } from '../world/WorldDepth';

export function createCottageValleyLights(
  scene: Phaser.Scene,
  saves: SaveService,
): InteractionTarget | null {
  const save = saves.load();
  if (!save) return null;
  const progress = getValleyLightsProgress(save);
  let lit = progress.chapter === 5;
  if (resolvePipPresence(save).area !== 'moonflower-cottage') return null;

  const { x, y } = resolveCottageSemanticAnchor(
    COTTAGE_SEMANTIC_ANCHOR_IDS.storyDisplayFive,
  ).position;
  const lantern = scene.add.graphics({ x, y }).setDepth(worldDepthForY(y));
  lantern.fillStyle(0x57444f, 0.85).fillEllipse(0, 9, 74, 19);
  lantern.fillStyle(0x9c715a).fillRoundedRect(-26, -38, 52, 41, 9);
  lantern.fillStyle(0xe7bc83).fillRoundedRect(-19, -34, 38, 30, 7);
  lantern.fillStyle(0x7e5361).fillEllipse(0, -39, 50, 13);
  const glow = scene.add
    .graphics({ x, y })
    .setDepth(lantern.depth + 0.01)
    .setName('cottage-valley-lights:glow')
    .setVisible(lit);
  glow.fillStyle(0xffdd86, 0.28).fillEllipse(0, -18, 111, 90);
  glow.fillStyle(0xfff2ad, 0.97).fillCircle(0, -20, 13);
  glow.fillStyle(0xfff6d5, 0.78).fillCircle(-22, -32, 4).fillCircle(26, -48, 3);

  const pip = createCoreNpcSprite(scene, 'pip', x + 64, y + 8, 'world', 'happy');
  pip.setDisplaySize(94, 85).setDepth(worldDepthForY(pip.y));
  followUnicornNameTag(pip, 'Pip', 0xffd58f);
  return {
    id: 'interaction:cottage-valley-lights',
    label: 'Pip',
    actionLabel: 'Talk',
    actionKind: 'talk',
    position: { x: pip.x, y: pip.y },
    interactionRadius: 120,
    priority: 25,
    directArea: { width: 108, height: 105, offsetY: -30 },
    result: {
      type: 'callback',
      activate: () =>
        getWorldConversationPresenter().startShort(
          scene,
          'character:pip',
          'Pip',
          lit
            ? 'It still glows! The Valley Lights have a home here now. There is always room for another adventure.'
            : 'The tree, the crystals, the fireflies and the sea can hear one another again. Luma heard their song first. You brought it home. Shall we light the lantern?',
          {
            onComplete: () => {
              if (lit) return;
              try {
                if (!finishValleyLights(saves)) return;
                lit = true;
                glow.setVisible(true);
                getWorldFeedbackPresenter(scene).showGuidance(
                  'The Valley Lights are home. Your story is in the Wonderbook.',
                );
              } catch {
                getWorldFeedbackPresenter(scene).showGuidance(
                  'The lantern could not be saved. Talk to Pip to try again.',
                );
              }
            },
          },
        ),
    },
  };
}
