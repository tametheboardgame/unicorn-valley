import { formatShimmers } from '../economy/formatShimmers';
import Phaser from 'phaser';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { gameEventBus } from '../events/GameEventBus';
import { isInteractionModalActive } from '../interaction/InteractionModalState';
import { claimTransientFeedback } from './TransientFeedbackCoordinator';
import {
  drawNotificationSurface,
  notificationCssColour,
  NOTIFICATION_PALETTES,
  type NotificationKind,
} from './NotificationTheme';
import { UI_FONT } from './uiTheme';

interface PendingFeedback {
  message: string;
  icon: string;
  kind: Extract<NotificationKind, 'reward' | 'wonderbook' | 'quest-complete'>;
}

export class RewardFeedback {
  private readonly unsubscriptions: (() => void)[] = [];
  private readonly activeObjects: Phaser.GameObjects.GameObject[] = [];
  private activeTimer: Phaser.Time.TimerEvent | null = null;
  private pendingTimer: Phaser.Time.TimerEvent | null = null;
  private pendingFeedback: PendingFeedback | null = null;
  private releaseActiveClaim: (() => void) | null = null;

  public constructor(private readonly scene: Phaser.Scene) {
    this.unsubscriptions.push(
      gameEventBus.on('ITEM_COLLECTED', ({ suppressRewardFeedback }) => {
        getVerticalSliceAudio().playSfx('collect');
        if (!suppressRewardFeedback) {
          this.show('Treasure added to your bag!', '🎁');
        }
      }),
      gameEventBus.on('DISCOVERY_UNLOCKED', ({ suppressRewardFeedback }) => {
        getVerticalSliceAudio().playSfx('discovery');
        if (!suppressRewardFeedback) {
          this.show('New discovery for your Wonderbook!', '✨', 'wonderbook');
        }
      }),
      gameEventBus.on('QUEST_COMPLETED', () => {
        getVerticalSliceAudio().playSfx('quest-complete');
        this.show('Quest Complete', '✦', 'quest-complete');
      }),
      gameEventBus.on('SHIMMER_REWARDED', ({ amount, balance }) => {
        getVerticalSliceAudio().playSfx('collect');
        this.show(`+${formatShimmers(amount)} earned! Balance: ${formatShimmers(balance)}`, '✨');
      }),
    );
  }

  public destroy(): void {
    this.activeTimer?.destroy();
    this.activeTimer = null;
    this.pendingTimer?.destroy();
    this.pendingTimer = null;
    this.pendingFeedback = null;
    for (const unsubscribe of this.unsubscriptions) {
      unsubscribe();
    }
    this.unsubscriptions.length = 0;
    this.clearActiveObjects();
  }

  private show(message: string, icon: string, kind: PendingFeedback['kind'] = 'reward'): void {
    const next = { message, icon, kind } satisfies PendingFeedback;
    if (isInteractionModalActive(this.scene)) {
      this.queueFeedback(next);
      return;
    }

    this.pendingFeedback = null;
    this.pendingTimer?.destroy();
    this.pendingTimer = null;
    this.showNow(next);
  }

  private queueFeedback(feedback: PendingFeedback): void {
    // Preserve a queued quest-complete moment if a lower-priority reward happens afterwards.
    if (this.pendingFeedback?.kind === 'quest-complete' && feedback.kind !== 'quest-complete') {
      this.schedulePendingFeedback();
      return;
    }
    this.pendingFeedback = feedback;
    this.schedulePendingFeedback();
  }

  private schedulePendingFeedback(): void {
    if (this.pendingTimer) {
      return;
    }
    this.pendingTimer = this.scene.time.delayedCall(220, () => {
      this.pendingTimer = null;
      const pending = this.pendingFeedback;
      if (!pending) {
        return;
      }
      if (isInteractionModalActive(this.scene)) {
        this.schedulePendingFeedback();
        return;
      }
      this.pendingFeedback = null;
      this.showNow(pending);
    });
  }

  private showNow(feedback: PendingFeedback): void {
    this.activeTimer?.destroy();
    this.activeTimer = null;
    this.clearActiveObjects();

    const transientKind = feedback.kind === 'quest-complete' ? 'quest-complete' : 'reward';
    const releaseClaim = claimTransientFeedback(this.scene, transientKind, () => {
      this.activeTimer?.destroy();
      this.activeTimer = null;
      this.clearActiveObjects();
    });
    if (!releaseClaim) {
      this.queueFeedback(feedback);
      return;
    }
    this.releaseActiveClaim = releaseClaim;

    const questComplete = feedback.kind === 'quest-complete';
    const x = GAME_WIDTH / 2;
    const y = questComplete ? GAME_HEIGHT / 2 : GAME_HEIGHT - 164;
    const width = questComplete ? 500 : 430;
    const height = questComplete ? 92 : 62;
    const palette = NOTIFICATION_PALETTES[feedback.kind];
    const surface = this.scene.add.graphics();
    drawNotificationSurface(surface, feedback.kind, 0, 0, width, height);
    const panel = this.scene.add.container(x, y, [surface]).setSize(width, height);
    panel.setName('reward-feedback-panel').setScrollFactor(0).setDepth(151);
    panel.setData('notification-kind', feedback.kind);
    const iconText = this.scene.add
      .text(x - (questComplete ? 194 : 178), y, feedback.icon, {
        color: notificationCssColour(palette.accent),
        fontFamily: UI_FONT,
        fontSize: questComplete ? '34px' : '25px',
      })
      .setName('reward-feedback-icon')
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(152);
    const label = this.scene.add
      .text(x + (questComplete ? 18 : 14), y, feedback.message, {
        color: palette.text,
        fontFamily: UI_FONT,
        fontSize: questComplete ? '25px' : '17px',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: questComplete ? 360 : 330 },
      })
      .setName('reward-feedback-label')
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(152);

    this.activeObjects.push(panel, iconText, label);

    const sparkleOffsets = questComplete ? [-178, 172] : [-140, 132];
    for (const [index, offset] of sparkleOffsets.entries()) {
      const sparkle = this.scene.add
        .text(x + offset, y + (index === 0 ? -37 : 37), index === 0 ? '✦' : '✧', {
          color: index === 0 ? '#fff2a6' : '#f0c9ff',
          fontFamily: UI_FONT,
          fontSize: questComplete ? '24px' : '20px',
          fontStyle: 'bold',
        })
        .setName(`reward-feedback-sparkle-${index}`)
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(153);
      this.activeObjects.push(sparkle);
      this.scene.tweens.add({
        targets: sparkle,
        y: sparkle.y - 12,
        alpha: 0.15,
        scale: 1.25,
        duration: 620 + index * 90,
        yoyo: true,
        repeat: 1,
        ease: 'Sine.InOut',
      });
    }

    panel.setScale(0.94);
    label.setAlpha(0);
    iconText.setAlpha(0);
    this.scene.tweens.add({
      targets: panel,
      scale: 1,
      duration: 150,
      ease: 'Back.Out',
    });
    this.scene.tweens.add({
      targets: [label, iconText],
      alpha: 1,
      duration: 160,
      ease: 'Sine.Out',
    });

    this.activeTimer = this.scene.time.delayedCall(questComplete ? 1800 : 2100, () => {
      const fading = [...this.activeObjects];
      this.scene.tweens.add({
        targets: fading,
        alpha: 0,
        y: '-=8',
        duration: 280,
        ease: 'Sine.In',
        onComplete: () => {
          // A later reward may replace this fading panel before its tween finishes.
          if (this.activeObjects.includes(panel)) this.clearActiveObjects();
        },
      });
      this.activeTimer = null;
    });
  }

  private clearActiveObjects(): void {
    this.scene.tweens.killTweensOf(this.activeObjects);
    for (const object of this.activeObjects) {
      object.destroy();
    }
    this.activeObjects.length = 0;
    this.releaseActiveClaim?.();
    this.releaseActiveClaim = null;
  }
}
