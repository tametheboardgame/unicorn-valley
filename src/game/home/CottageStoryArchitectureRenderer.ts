import type Phaser from 'phaser';
import {
  COTTAGE_SEMANTIC_ANCHOR_IDS,
  resolveCottageSemanticAnchor,
} from '../world/CottageSemanticAnchors';
import { worldDepthForY } from '../world/WorldDepth';
import { cottagePicture } from './CottageArt';

// The reserved alcove is decorative. It has no portal, interaction or pathfinding action.
export function renderCottageFuturePortalBay(scene: Phaser.Scene) {
  const { x, y } = resolveCottageSemanticAnchor(COTTAGE_SEMANTIC_ANCHOR_IDS.portalBay).position;
  return cottagePicture(
    scene,
    'bay',
    x,
    y,
    worldDepthForY(y - 120, -0.4),
    'cottage-story:future-portal-bay',
  );
}
