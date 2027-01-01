import type Phaser from 'phaser';
import { isInteractionModalActive } from '../interaction/InteractionModalState';
import { getVerticalSliceAudio } from './VerticalSliceAudio';

/** Optional speech for fixed NPC lines delivered as existing in-world
 * feedback rather than a modal conversation. The owner never speaks system
 * guidance or cancels another dialog's voice when this feedback expires. */
export class LegacyNpcSpeech {
  private revision = 0;
  private pending = false;
  private readonly owner = {};
  public show(scene: Phaser.Scene, speakerId: string, text: string): void {
    this.cancel();
    const revision = this.revision;
    this.pending = true;
    void import('../../content/voiceBindings')
      .then(({ resolveLegacyNpcVoiceBinding }) => {
        if (
          revision !== this.revision ||
          !scene.scene.isActive() ||
          isInteractionModalActive(scene)
        )
          return;
        const path = resolveLegacyNpcVoiceBinding(speakerId, text);
        if (path) getVerticalSliceAudio().playVoice(path, this.owner);
      })
      .catch(() => {
        /* The existing authored caption remains readable. */
      });
  }
  public update(scene: Phaser.Scene): void {
    if (this.pending && isInteractionModalActive(scene)) this.cancel();
  }
  public cancel(): void {
    this.revision += 1;
    this.pending = false;
    getVerticalSliceAudio().stopVoice(this.owner);
  }
}
export function npcFeedbackDuration(text: string, speakerId?: string): number {
  return speakerId ? Math.max(3900, Math.min(14000, 1000 + text.length * 60)) : 3900;
}
