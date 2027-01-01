import Phaser from 'phaser';
import type {
  CharacterId,
  DialogueChoice,
  DialogueDefinition,
  DialogueEffect,
  DialogueId,
  DialogueNodeId,
} from '../../content/contentTypes';
import { characterRegistry, dialogueRegistry } from '../../content/registries';
import { PointerTouchInputAdapter } from '../input/PointerTouchInputAdapter';
import { setInteractionModalActive } from '../interaction/InteractionModalState';
import { getBrowserSaveService } from '../save/browserSaveService';
import { preemptTransientFeedbackForDialogue } from '../ui/TransientFeedbackCoordinator';
import { applyDialogueEffects } from './applyDialogueEffects';
import { DialogueCard } from './DialogueCard';
import { DialogueSession } from './DialogueSession';

export interface WorldConversationOptions {
  onComplete?: () => void;
  onClose?: () => void;
  onChoice?: (choiceId: string) => void;
}

export interface WorldConversationChoice {
  id: string;
  label: string;
  followUpMessage?: string;
}

interface ActiveConversation {
  scene: Phaser.Scene;
  pointer: PointerTouchInputAdapter;
  card: DialogueCard;
  session: DialogueSession;
  options: WorldConversationOptions;
  keyHandler: (event: KeyboardEvent) => void;
  closing: boolean;
  supportingPortrait: Phaser.GameObjects.Sprite | null;
  supportingPortraitRequestId: number;
  speakerNameOverride?: string;
}

/** Canonical, scene-independent owner for ordinary in-world conversations. */
export class WorldConversationPresenter {
  private active: ActiveConversation | null = null;

  public start(
    scene: Phaser.Scene,
    dialogueId: DialogueId,
    options: WorldConversationOptions = {},
  ): void {
    this.close(false);
    this.startDefinition(scene, dialogueRegistry.get(dialogueId), options);
  }

  public startShort(
    scene: Phaser.Scene,
    speakerId: string,
    speakerName: string,
    message: string,
    options: WorldConversationOptions = {},
  ): void {
    const nodeId = 'world-conversation:short-line' as DialogueNodeId;
    this.startDefinition(
      scene,
      {
        id: 'dialogue:world-conversation-short' as DialogueId,
        name: 'In-world short conversation',
        startNodeId: nodeId,
        nodes: [
          {
            id: nodeId,
            type: 'line',
            speakerId: speakerId as CharacterId,
            text: message,
          },
        ],
      },
      options,
      speakerName,
    );
  }

  public startChoice(
    scene: Phaser.Scene,
    speakerId: string,
    speakerName: string,
    prompt: string,
    choices: readonly WorldConversationChoice[],
    options: WorldConversationOptions = {},
  ): void {
    const choiceNodeId = 'world-conversation:short-choice' as DialogueNodeId;
    const lineNodes = choices.flatMap((choice, index) =>
      choice.followUpMessage
        ? [
            {
              id: `world-conversation:short-choice:follow-up:${index}` as DialogueNodeId,
              type: 'line' as const,
              speakerId: speakerId as CharacterId,
              text: choice.followUpMessage,
            },
          ]
        : [],
    );
    this.startDefinition(
      scene,
      {
        id: 'dialogue:world-conversation-choice' as DialogueId,
        name: 'In-world choice conversation',
        startNodeId: choiceNodeId,
        nodes: [
          {
            id: choiceNodeId,
            type: 'choice',
            speakerId: speakerId as CharacterId,
            prompt,
            choices: choices.map((choice, index) => ({
              id: choice.id,
              label: choice.label,
              nextNodeId: choice.followUpMessage
                ? (`world-conversation:short-choice:follow-up:${index}` as DialogueNodeId)
                : undefined,
            })),
          },
          ...lineNodes,
        ],
      },
      options,
      speakerName,
    );
  }

  private startDefinition(
    scene: Phaser.Scene,
    definition: DialogueDefinition,
    options: WorldConversationOptions,
    speakerNameOverride?: string,
  ): void {
    const pointer = new PointerTouchInputAdapter();
    const active: ActiveConversation = {
      scene,
      pointer,
      card: new DialogueCard(scene, pointer, () => this.advance()),
      session: new DialogueSession(definition),
      options,
      keyHandler: () => undefined,
      closing: false,
      supportingPortrait: null,
      supportingPortraitRequestId: 0,
      speakerNameOverride,
    };
    active.keyHandler = (event) => {
      if (event.repeat) return;
      const node = active.session.getCurrentNode();
      const choice =
        node?.type === 'choice' && /^[1-9]$/.test(event.key)
          ? node.choices[Number(event.key) - 1]
          : undefined;
      if (!choice && !['Escape', 'Enter', 'Space', 'KeyE'].includes(event.code)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (choice) this.choose(choice);
      else if (event.code === 'Escape') this.close(false);
      else this.advance();
    };
    globalThis.addEventListener?.('keydown', active.keyHandler, true);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.active === active) this.close(false);
    });
    this.active = active;
    preemptTransientFeedbackForDialogue(scene);
    setInteractionModalActive(scene, true);
    this.refresh(speakerNameOverride);
  }

  public isActive(scene?: Phaser.Scene): boolean {
    return this.active !== null && (!scene || this.active.scene === scene);
  }

  private advance(): void {
    const active = this.active;
    if (!active || active.closing) return;
    const node = active.session.getCurrentNode();
    if (node?.type === 'line') {
      active.session.advanceLine();
      this.refresh();
      return;
    }
    const choice = active.session.getDefaultChoice();
    if (choice) this.choose(choice);
  }

  private choose(choice: DialogueChoice): void {
    const active = this.active;
    if (!active || active.closing) return;
    const effects: readonly DialogueEffect[] = active.session.choose(choice.id);
    applyDialogueEffects(getBrowserSaveService(), effects);
    const onChoice = active.options.onChoice;
    if (active.session.isComplete()) {
      this.close(true);
      onChoice?.(choice.id);
      return;
    }
    onChoice?.(choice.id);
    this.refresh();
  }

  private refresh(speakerNameOverride?: string): void {
    const active = this.active;
    if (!active) return;
    const node = active.session.getCurrentNode();
    if (!node || active.session.isComplete()) {
      this.close(true);
      return;
    }
    const speakerName =
      speakerNameOverride ??
      active.speakerNameOverride ??
      characterRegistry.get(node.speakerId).name;
    const dialogueId = active.session.getDialogueId();
    // Keep the expanding exact-text binding registry out of first-playable
    // assets. Generic runtime messages remain immediately text-only.
    const voicePath =
      dialogueId === 'dialogue:world-conversation-short' ||
      dialogueId === 'dialogue:world-conversation-choice'
        ? null
        : import('../../content/voiceBindings').then(({ resolveVoiceBinding }) =>
            resolveVoiceBinding(dialogueId, node),
          );
    active.card.show(node, speakerName, (choice) => this.choose(choice), voicePath);
    this.syncSupportingPortrait(active, node.speakerId);
  }

  private syncSupportingPortrait(active: ActiveConversation, speakerId: string): void {
    active.supportingPortrait?.destroy();
    active.supportingPortrait = null;
    const requestId = ++active.supportingPortraitRequestId;

    void import('./SupportingDialoguePortrait')
      .then(({ createSupportingDialoguePortrait }) => {
        if (
          this.active !== active ||
          active.closing ||
          requestId !== active.supportingPortraitRequestId
        ) {
          return;
        }

        active.supportingPortrait = createSupportingDialoguePortrait(active.scene, speakerId);
      })
      .catch(() => {
        // DialogueCard's readable initial fallback remains if optional art cannot load.
      });
  }

  private close(completed: boolean): void {
    const active = this.active;
    if (!active || active.closing) return;
    active.closing = true;
    active.supportingPortraitRequestId += 1;
    this.active = null;
    globalThis.removeEventListener?.('keydown', active.keyHandler, true);
    active.supportingPortrait?.destroy();
    active.supportingPortrait = null;
    active.session.close();
    active.card.destroy();
    active.pointer.destroy();
    setInteractionModalActive(active.scene, false);
    (completed ? active.options.onComplete : active.options.onClose)?.();
  }
}

let presenter: WorldConversationPresenter | null = null;

export function getWorldConversationPresenter(): WorldConversationPresenter {
  presenter ??= new WorldConversationPresenter();
  return presenter;
}
