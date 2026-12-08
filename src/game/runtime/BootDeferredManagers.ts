import type Phaser from 'phaser';
import { getAmbientPopulationWorldManager } from '../population/AmbientPopulationWorldManager';
import { getTitleSettingsEnhancementManager } from '../settings/TitleSettingsEnhancementManager';
import { getCoreNpcProductionPresentationManager } from '../visual/CoreNpcProductionPresentationManager';
import { getR65StarlightBeachGatewayManager } from '../world/R65StarlightBeachGatewayManager';

export function startBootDeferredManagers(game: Phaser.Game): void {
  getR65StarlightBeachGatewayManager(game);
  getCoreNpcProductionPresentationManager(game);
  getAmbientPopulationWorldManager(game);
  getTitleSettingsEnhancementManager(game);
}
