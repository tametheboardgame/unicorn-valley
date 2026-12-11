import Phaser from 'phaser';
import { returnFromMiniGame } from '../MiniGameLauncher';
import { readMiniGameSession } from '../MiniGameSession';
import { CrystalariumFullMode } from './CrystalariumFullMode';
import { isFullCrystalariumSession, isGrottoOpeningSession } from './CrystalariumFullPersistence';

export class CrystalariumActivityScene extends Phaser.Scene {
  public constructor() {
    super('CrystalariumActivityScene');
  }

  public create(data: unknown): void {
    const session = readMiniGameSession(data);
    if (!session || session.gameId !== 'crystalarium') {
      this.scene.start('TitleScene');
      return;
    }
    const returnToCaller = () => returnFromMiniGame(this, session);
    if (!isFullCrystalariumSession(session) && !isGrottoOpeningSession(session)) {
      returnToCaller();
      return;
    }
    new CrystalariumFullMode(this, session, returnToCaller).start();
  }
}
