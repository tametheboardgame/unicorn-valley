import Phaser from 'phaser';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { returnFromMiniGame } from '../minigames/MiniGameLauncher';
import { readMiniGameSession } from '../minigames/MiniGameSession';
import { getBrowserSaveService } from '../save/browserSaveService';
import { bindSceneLifecycle } from '../scenes/SceneLifecycleScope';
import { openGolf } from '../ui/MoonbeamGolf';

export class MoonbeamGolfScene extends Phaser.Scene {
  constructor() {
    super('MoonbeamGolfScene');
  }
  public create(data: unknown): void {
    const session = readMiniGameSession(data);
    if (!session || session.gameId !== MINI_GAME_IDS.moonbeamGolf) {
      this.scene.start('TitleScene');
      return;
    }
    const scope = bindSceneLifecycle(this.events);
    const close = openGolf(
      () => {
        if (this.scene.isActive()) returnFromMiniGame(this, session);
      },
      session.source === 'world' ? getBrowserSaveService() : undefined,
    );
    if (close) scope.own(close);
  }
}
