import { meadowHedges } from './MeadowPlanting';
import { meadowPicture } from './MeadowArt';
import type Phaser from 'phaser';
import { RAINBOW_MEADOW_LAYOUT } from './RainbowMeadowMap';
import { worldDepthForY } from './WorldDepth';

function createHedge(
  scene: Phaser.Scene,
  hedge: (typeof RAINBOW_MEADOW_LAYOUT.boundaries.hedges)[number],
): void {
  const bush = meadowHedges(scene);
  const horizontal = hedge.width >= hedge.height;
  const length = horizontal ? hedge.width : hedge.height;
  const count = Math.max(3, Math.ceil(length / 58));

  for (let index = 0; index < count; index += 1) {
    const progress = count <= 1 ? 0.5 : index / (count - 1);
    const primaryOffset = (progress - 0.5) * Math.max(0, length - 48);
    const wobble = index % 2 === 0 ? -7 : 7;
    const worldX = hedge.x + (horizontal ? primaryOffset : wobble);
    const worldY = hedge.y + (horizontal ? wobble : primaryOffset);
    bush(worldX, worldY, index).setName(`rainbow-meadow:boundary:hedge:${hedge.id}:bush:${index}`);
  }
}

export function createRainbowMeadowBoundaryPresentation(scene: Phaser.Scene): void {
  const { hedges, raceFence, crystalRocks, wildflowerPockets } = RAINBOW_MEADOW_LAYOUT.boundaries;
  for (const hedge of hedges) createHedge(scene, hedge);
  for (const { id, x1, x2, y1 } of raceFence) {
    meadowPicture(scene, (x1 + x2) / 2, y1, `rail-${x2 - x1 + 28}`)
      .setName(`rainbow-meadow:boundary:race-fence:${id}`)
      .setDepth(worldDepthForY(y1 + 25));
  }
  for (const rock of crystalRocks) {
    meadowPicture(scene, rock.x, rock.y, `crag-${rock.kind}`)
      .setDisplaySize(rock.width, rock.height)
      .setName(`rainbow-meadow:boundary:crystal-rock:${rock.id}`)
      .setDepth(worldDepthForY(rock.y + rock.collisionHeight / 2));
  }
  for (const pocket of wildflowerPockets) {
    meadowPicture(scene, pocket.x, pocket.y, 'bed')
      .setOrigin(0.5, 0.68)
      .setScale(pocket.width / 188)
      .setName(`rainbow-meadow:boundary:wildflowers:${pocket.id}`)
      .setDepth(worldDepthForY(pocket.y, -0.3));
  }
}
