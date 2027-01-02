import Phaser from 'phaser';
import { MARIGOLD_CHARACTER_ID } from '../../content/r4PicnicEvent';
import { isPipIntroduced, PIP_POSITION } from '../intro/PipIntro';
import { isJustGamesOpen } from '../minigames/MiniGameSession';
import { isInteractionModalActive } from '../interaction/InteractionModalState';
import { RefreshThrottle } from '../performance/RefreshThrottle';
import { SUPPORTING_RESIDENT_ART_LAYOUT } from '../population/SupportingResidentArt';
import { getBrowserSaveService } from '../save/browserSaveService';
import { followUnicornNameTag } from '../ui/CharacterNameTag';
import {
  CoreNpcPresenceService,
  type MarigoldPresenceArea,
  NOVA_CHARACTER_ID,
  PIP_CHARACTER_ID,
  type NovaPresenceArea,
} from '../world/CoreNpcPresenceService';
import { RAINBOW_MEADOW_LAYOUT } from '../world/RainbowMeadowMap';
import { SUNBEAM_VILLAGE_MAP } from '../world/SunbeamVillageMap';
import { worldDepthForY } from '../world/WorldDepth';
import { addCoreNpcIdleTween, createCoreNpcSprite } from './CoreNpcProductionArt';
import { createNovaPresentationSprite, ensureNovaPresentationTexture } from './NovaPresentation';
import {
  createVillageCoreResidentSprite,
  type VillageCoreResidentId,
} from './VillageCoreResidentArt';

const LUMI_WORLD_POSITION = { x: 2980, y: 1530 } as const;
const NOVA_PRESENCE_REFRESH_MS = 500;
function sceneIfActive(game: Phaser.Game, key: string): Phaser.Scene | null {
  const scene = game.scene.getScene(key);
  return scene?.scene.isActive() ? scene : null;
}

function destroyNamedObject(scene: Phaser.Scene, name: string): void {
  const object = scene.children.getByName(name);
  if (!object) {
    return;
  }
  scene.tweens.killTweensOf(object);
  object.destroy();
}

function hideLumiPlaceholder(scene: Phaser.Scene): void {
  const container = scene.children.list.find(
    (object): object is Phaser.GameObjects.Container =>
      object instanceof Phaser.GameObjects.Container &&
      object.name === 'lumi-woods-presentation' &&
      Math.abs(object.x - LUMI_WORLD_POSITION.x) <= 1 &&
      Math.abs(object.y - LUMI_WORLD_POSITION.y) <= 1,
  );
  if (!container) {
    return;
  }

  for (const child of container.list) {
    const keepPrompt =
      child instanceof Phaser.GameObjects.Text && child.text.includes('Talk to Lumi');
    if (keepPrompt || child instanceof Phaser.GameObjects.Zone) {
      continue;
    }
    if ('setVisible' in child && typeof child.setVisible === 'function') {
      child.setVisible(false);
    }
  }
}

export class CoreNpcProductionPresentationManager {
  private readonly presenceService = new CoreNpcPresenceService(getBrowserSaveService());
  private readonly presenceRefresh = new RefreshThrottle(NOVA_PRESENCE_REFRESH_MS);
  private novaArea: NovaPresenceArea = 'rainbow-run-hub';
  private travellingNova: Phaser.GameObjects.Sprite | null = null;
  private marigoldArea: MarigoldPresenceArea = 'sunbeam-village';

  public constructor(private readonly game: Phaser.Game) {
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
    this.game.events.once(Phaser.Core.Events.DESTROY, () => {
      this.game.events.off(Phaser.Core.Events.POST_STEP, this.update, this);
    });
  }

  private update(): void {
    if (!isJustGamesOpen(this.game.scene) && this.presenceRefresh.shouldRun(Date.now())) {
      this.refreshPresenceAuthority();
    }
    this.refreshPipWorld();
    this.refreshVillageWorld();
    this.refreshMarigoldWorld();
    this.refreshNovaWorld();
    this.refreshLumiWorld();
  }

  private refreshPresenceAuthority(): void {
    const novaPresence = this.presenceService.resolve(NOVA_CHARACTER_ID);
    this.novaArea =
      novaPresence?.area === 'picnic-hill' || novaPresence?.area === 'moonflower-cottage'
        ? novaPresence.area
        : 'rainbow-run-hub';

    const marigoldPresence = this.presenceService.resolve(MARIGOLD_CHARACTER_ID);
    this.marigoldArea =
      marigoldPresence?.area === 'picnic-hill' ? 'picnic-hill' : 'sunbeam-village';
  }

  private refreshPipWorld(): void {
    const scene = sceneIfActive(this.game, 'MoonflowerGladeScene');
    if (
      !scene ||
      !isPipIntroduced(getBrowserSaveService().load()) ||
      this.presenceService.resolve(PIP_CHARACTER_ID)?.area !== 'moonflower-glade' ||
      scene.children.getByName('core-npc:pip:world')
    ) {
      return;
    }
    const pip = createCoreNpcSprite(scene, 'pip', PIP_POSITION.x, PIP_POSITION.y + 8, 'world')
      .setDisplaySize(92, 74)
      .setDepth(worldDepthForY(PIP_POSITION.y + 44, 0.35));
    addCoreNpcIdleTween(scene, pip, 'pip', 4);
  }

  private refreshVillageWorld(): void {
    const scene = sceneIfActive(this.game, 'SunbeamVillageScene');
    if (!scene) {
      return;
    }

    this.ensureVillageNpc(scene, 'willow', 4);
    if (this.marigoldArea === 'sunbeam-village') {
      this.ensureVillageNpc(scene, 'marigold', 4);
    }
    // Presence changes are committed immediately, but an NPC already visible in the current
    // scene keeps that scene-session lease until the player leaves. On the next Sunbeam load
    // the picnic authority prevents Marigold being recreated.
    this.ensureVillageNpc(scene, 'pebble', 5);
  }

  private ensureVillageNpc(scene: Phaser.Scene, id: VillageCoreResidentId, yOffset: number): void {
    const objectName = `core-npc:${id}:world`;
    if (scene.children.getByName(objectName)) {
      return;
    }
    const marker = SUNBEAM_VILLAGE_MAP.npcMarkers.find((candidate) => candidate.id === id);
    if (!marker) {
      return;
    }

    const sprite = createVillageCoreResidentSprite(scene, id, objectName)
      .setPosition(marker.position.x, marker.position.y + yOffset)
      .setDepth(
        worldDepthForY(
          marker.position.y + SUPPORTING_RESIDENT_ART_LAYOUT.displayHeight * 0.44,
          0.32,
        ),
      );
    followUnicornNameTag(sprite, id[0].toUpperCase() + id.slice(1));
    // Static village core residents deliberately share the exact art geometry used by moving
    // supporting residents. They remain fixed in place and receive no idle bob/tween.
  }

  private refreshMarigoldWorld(): void {
    const scene = sceneIfActive(this.game, 'RainbowMeadowScene');
    if (!scene) {
      return;
    }

    if (this.marigoldArea !== 'picnic-hill') {
      destroyNamedObject(scene, 'core-npc:marigold:picnic');
      return;
    }

    if (scene.children.getByName('core-npc:marigold:picnic')) {
      return;
    }

    const marigold = createVillageCoreResidentSprite(scene, 'marigold', 'core-npc:marigold:picnic')
      .setPosition(
        RAINBOW_MEADOW_LAYOUT.picnicHill.marigold.x,
        RAINBOW_MEADOW_LAYOUT.picnicHill.marigold.y,
      )
      .setDepth(
        worldDepthForY(
          RAINBOW_MEADOW_LAYOUT.picnicHill.marigold.y +
            SUPPORTING_RESIDENT_ART_LAYOUT.displayHeight * 0.44,
          0.32,
        ),
      );
    followUnicornNameTag(marigold, 'Marigold', 0xffd381);
  }

  private refreshNovaWorld(): void {
    const scene = sceneIfActive(this.game, 'RainbowMeadowScene');
    if (!scene) {
      return;
    }

    if (this.novaArea === 'moonflower-cottage') {
      destroyNamedObject(scene, 'core-npc:nova:world');
      destroyNamedObject(scene, 'core-npc:nova:picnic');
      return;
    }

    if (this.novaArea === 'picnic-hill') {
      destroyNamedObject(scene, 'core-npc:nova:world');
      this.ensurePicnicNova(scene);
      return;
    }

    const picnicNova = scene.children.getByName('core-npc:nova:picnic');
    if (picnicNova instanceof Phaser.GameObjects.Sprite) {
      if (this.travellingNova !== picnicNova && !isInteractionModalActive(scene)) {
        this.travelPicnicNova(scene, picnicNova);
      }
    }
    destroyNamedObject(scene, 'core-npc:nova:world');
  }

  // Presence is committed in the save before this presentation begins. If the
  // player leaves, closes or reloads mid-walk, the next hub entry still has Nova.
  // Only the current Meadow scene retains a temporary, non-interactive sprite.
  private travelPicnicNova(scene: Phaser.Scene, nova: Phaser.GameObjects.Sprite): void {
    this.travellingNova = nova;
    const hub = RAINBOW_MEADOW_LAYOUT.hubFeatures.rainbowRunEntrance;
    const spur = RAINBOW_MEADOW_LAYOUT.structuralPaths.find(
      ({ id }) => id === 'rainbow-run-hub-spur',
    );
    const waypoints = [
      { x: 2070, y: 1690 },
      { x: 2100, y: 1480 },
      { x: 2030, y: 1060 },
      ...(spur?.points.slice(0, -1) ?? [hub.approach, hub.position]),
    ];
    nova.setName('core-npc:nova:departing');
    nova.once('destroy', () => {
      if (this.travellingNova === nova) this.travellingNova = null;
    });
    const walkA = ensureNovaPresentationTexture(scene, 'walk-a');
    const walkB = ensureNovaPresentationTexture(scene, 'walk-b');
    let leg = 0;
    const advance = () => {
      if (!nova.active || !scene.scene.isActive()) return;
      const point = waypoints[leg++];
      if (!point) {
        nova.destroy();
        return;
      }
      const distance = Phaser.Math.Distance.Between(nova.x, nova.y, point.x, point.y);
      nova.setFlipX(point.x < nova.x);
      scene.tweens.add({
        targets: nova,
        x: point.x,
        y: point.y,
        duration: Math.max(80, (distance / 320) * 1000),
        ease: 'Linear',
        onUpdate: () => {
          const texture = Math.floor(scene.time.now / 165) % 2 === 0 ? walkA : walkB;
          if (nova.texture.key !== texture) nova.setTexture(texture);
          nova.setDepth(worldDepthForY(nova.y + 56, 0.32));
        },
        onComplete: advance,
      });
    };
    advance();
  }

  private ensurePicnicNova(scene: Phaser.Scene): void {
    if (scene.children.getByName('core-npc:nova:picnic')) {
      return;
    }

    const nova = createNovaPresentationSprite(scene, 'core-npc:nova:picnic')
      .setPosition(
        RAINBOW_MEADOW_LAYOUT.picnicHill.nova.x,
        RAINBOW_MEADOW_LAYOUT.picnicHill.nova.y + 4,
      )
      .setDepth(worldDepthForY(RAINBOW_MEADOW_LAYOUT.picnicHill.nova.y + 56, 0.32));
    followUnicornNameTag(nova, 'Nova', 0xf1a7d3);
    // Nova stands on the picnic ground; no floating idle or body-angle tween.
  }

  private refreshLumiWorld(): void {
    const scene = sceneIfActive(this.game, 'WhisperingWoodsScene');
    if (!scene || scene.children.getByName('core-npc:lumi:world')) {
      return;
    }

    // Lumi only appears after the Starwell manager has materialised her interaction container.
    const lumiContainer = scene.children.list.find(
      (object) =>
        object instanceof Phaser.GameObjects.Container &&
        object.name === 'lumi-woods-presentation' &&
        Math.abs(object.x - LUMI_WORLD_POSITION.x) <= 1 &&
        Math.abs(object.y - LUMI_WORLD_POSITION.y) <= 1,
    );
    if (!lumiContainer) {
      return;
    }

    hideLumiPlaceholder(scene);
    const lumi = createCoreNpcSprite(
      scene,
      'lumi',
      LUMI_WORLD_POSITION.x,
      LUMI_WORLD_POSITION.y + 3,
      'world',
    )
      .setDisplaySize(108, 90)
      .setDepth(worldDepthForY(LUMI_WORLD_POSITION.y + 50, 0.34));
    followUnicornNameTag(lumi, 'Lumi', 0x99c8f1);
    addCoreNpcIdleTween(scene, lumi, 'lumi', 4);
  }
}

let browserCoreNpcProductionPresentationManager: CoreNpcProductionPresentationManager | null = null;

export function getCoreNpcProductionPresentationManager(
  game: Phaser.Game,
): CoreNpcProductionPresentationManager {
  browserCoreNpcProductionPresentationManager ??= new CoreNpcProductionPresentationManager(game);
  return browserCoreNpcProductionPresentationManager;
}
