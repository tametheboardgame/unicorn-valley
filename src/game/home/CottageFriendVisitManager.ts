import { hoofShadow } from '../population/ResidentPresentation';
import type Phaser from 'phaser';
import { characterRegistry, dialogueRegistry } from '../../content/registries';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { DialogueCard } from '../dialogue/DialogueCard';
import { DialogueSession } from '../dialogue/DialogueSession';
import type { InputController } from '../input/InputController';
import type { PointerTouchInputAdapter } from '../input/PointerTouchInputAdapter';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import type { SaveService } from '../save/SaveService';
import { createResidentNameTag, unicornNameTagY } from '../ui/CharacterNameTag';
import type { CoreNpcId } from '../visual/CoreNpcProductionArt';
import { resolveCottageSemanticAnchor } from '../world/CottageSemanticAnchors';
import { worldDepthForY } from '../world/WorldDepth';
import type { CottageHomeView } from './CottageHomeView';
import { FriendVisitService, type ResolvedFriendVisit } from './FriendVisitService';

export const COTTAGE_FRIEND_VISIT_INTERACTION_ID = 'interaction:cottage-friend-visit';

function coreNpcIdForCharacter(characterId: string): CoreNpcId | null {
  switch (characterId) {
    case 'character:nova':
      return 'nova';
    case 'character:willow':
      return 'willow';
    case 'character:pip':
      return 'pip';
    case 'character:pebble':
      return 'pebble';
    case 'character:lumi':
      return 'lumi';
    case 'character:marigold':
      return 'marigold';
    default:
      return null;
  }
}

export class CottageFriendVisitManager {
  private readonly service: FriendVisitService;
  private visit: ResolvedFriendVisit | null;
  private dialogueCard: DialogueCard | null = null;
  private dialogueSession: DialogueSession | null = null;
  private visitorObjects: Phaser.GameObjects.GameObject[] = [];
  private visitorGeneration = 0;

  public constructor(
    private readonly scene: Phaser.Scene,
    saveService: SaveService,
    homeView: CottageHomeView,
    private readonly pointerInput: PointerTouchInputAdapter,
  ) {
    this.service = new FriendVisitService(saveService);
    this.visit = this.service.resolveNextVisit(homeView);
    if (this.visit) {
      this.renderVisitor(this.visit);
    }
  }

  public getInteraction(): InteractionTarget | null {
    if (!this.visit || this.dialogueSession) {
      return null;
    }

    const character = characterRegistry.get(this.visit.definition.characterId);
    const anchor = resolveCottageSemanticAnchor(this.visit.definition.anchorId);
    return {
      id: COTTAGE_FRIEND_VISIT_INTERACTION_ID,
      label: `${character.name} is visiting`,
      actionLabel: 'Say hello',
      position: anchor.interactionPosition ?? anchor.position,
      interactionRadius: 155,
      directArea: { width: 115, height: 135, offsetY: -45 },
      priority: 45,
      result: {
        type: 'callback',
        activate: () => this.activate(),
      },
    };
  }

  public activate(): void {
    if (!this.visit || this.dialogueSession) {
      return;
    }

    this.dialogueCard ??= new DialogueCard(this.scene, this.pointerInput);
    this.dialogueSession = new DialogueSession(dialogueRegistry.get(this.visit.dialogueId));
    this.refreshDialogue();
  }

  public update(input: InputController): boolean {
    if (!this.dialogueSession) {
      return false;
    }

    if (input.justPressed('BACK')) {
      this.dialogueSession.close();
      this.dialogueSession = null;
      this.dialogueCard?.hide();
      return true;
    }

    if (!input.justPressed('INTERACT')) {
      return true;
    }

    const node = this.dialogueSession.getCurrentNode();
    if (node?.type === 'line') {
      this.dialogueSession.advanceLine();
      this.refreshDialogue();
      return true;
    }

    const choice = this.dialogueSession.getDefaultChoice();
    if (choice) {
      this.dialogueSession.choose(choice.id);
      this.refreshDialogue();
    }
    return true;
  }

  public destroy(): void {
    this.dialogueSession?.close();
    this.dialogueSession = null;
    this.dialogueCard?.destroy();
    this.dialogueCard = null;
    this.clearVisitor();
    this.visit = null;
  }

  private refreshDialogue(): void {
    if (!this.dialogueSession || !this.visit) {
      return;
    }

    if (this.dialogueSession.isComplete()) {
      this.service.completeVisit(this.visit);
      this.dialogueSession.close();
      this.dialogueSession = null;
      this.dialogueCard?.hide();
      this.clearVisitor();
      this.visit = null;
      return;
    }

    const node = this.dialogueSession.getCurrentNode();
    if (!node) {
      return;
    }

    const speaker = characterRegistry.get(node.speakerId);
    const dialogueId = this.dialogueSession.getDialogueId();
    const voicePath = import('../../content/voiceBindings').then(({ resolveVoiceBinding }) =>
      resolveVoiceBinding(dialogueId, node),
    );
    this.dialogueCard?.show(
      node,
      speaker.name,
      (choice) => {
        this.dialogueSession?.choose(choice.id);
        this.refreshDialogue();
      },
      voicePath,
    );
  }

  private renderVisitor(visit: ResolvedFriendVisit): void {
    const generation = ++this.visitorGeneration;
    const { x, y } = resolveCottageSemanticAnchor(visit.definition.anchorId).position;
    const character = characterRegistry.get(visit.definition.characterId);
    const coreNpcId = coreNpcIdForCharacter(visit.definition.characterId);
    const visitorDepth = worldDepthForY(y + 46, 0.18);

    const fallbackVisitor = coreNpcId ? [] : this.renderFallbackVisitor(visit, x, y, visitorDepth);
    const label = createResidentNameTag(this.scene, character.name, y - 49)
      .setX(x)
      .setDepth(visitorDepth + 0.01);

    this.visitorObjects = [...fallbackVisitor, label];
    if (coreNpcId) {
      void this.renderProductionVisitor(coreNpcId, x, y, generation, visitorDepth, label);
    }
  }

  private async renderProductionVisitor(
    coreNpcId: CoreNpcId,
    x: number,
    y: number,
    generation: number,
    visitorDepth: number,
    label: Phaser.GameObjects.Container,
  ): Promise<void> {
    const [{ addCoreNpcIdleTween, createCoreNpcSprite }, village] = await Promise.all([
      import('../visual/CoreNpcProductionArt'),
      import('../visual/VillageCoreResidentArt'),
    ]);
    if (generation !== this.visitorGeneration || !this.visit) {
      return;
    }

    const sprite = village.isVillageCoreResidentId(coreNpcId)
      ? village
          .createVillageCoreResidentSprite(
            this.scene,
            coreNpcId,
            `cottage-friend-visit:${coreNpcId}`,
          )
          .setPosition(x, y + 7)
      : createCoreNpcSprite(this.scene, coreNpcId, x, y + 7, 'world');
    sprite.setDepth(visitorDepth);
    if (coreNpcId === 'nova') sprite.setName('cottage-friend-visit:nova');
    if (coreNpcId !== 'nova' && !village.isVillageCoreResidentId(coreNpcId)) {
      sprite.setDisplaySize(coreNpcId === 'pip' ? 96 : 112, coreNpcId === 'pip' ? 78 : 92);
    }
    if (coreNpcId === 'willow') sprite.setFlipX(true);
    if (!isReducedMotionEnabled() && coreNpcId === 'pip') {
      addCoreNpcIdleTween(this.scene, sprite, coreNpcId, 4);
    }
    label.setY(unicornNameTagY(sprite) - 4);
    this.visitorObjects.push(hoofShadow(sprite).setDepth(visitorDepth - 0.01), sprite);
  }

  private renderFallbackVisitor(
    visit: ResolvedFriendVisit,
    x: number,
    y: number,
    visitorDepth: number,
  ): Phaser.GameObjects.GameObject[] {
    const body = this.scene.add
      .circle(x, y, 54, 0xfff4df, 0.98)
      .setStrokeStyle(6, 0xb78bc4, 0.9)
      .setDepth(visitorDepth - 0.1);
    const icon = this.scene.add
      .text(x, y - 3, visit.definition.icon, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '48px',
      })
      .setOrigin(0.5)
      .setDepth(visitorDepth);
    return [body, icon];
  }

  private clearVisitor(): void {
    this.visitorGeneration += 1;
    for (const object of this.visitorObjects) {
      this.scene.tweens.killTweensOf(object);
      object.destroy();
    }
    this.visitorObjects = [];
  }
}
