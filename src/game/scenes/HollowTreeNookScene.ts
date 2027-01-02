import type Phaser from 'phaser';
import { HOLLOW_TREE_HEART_DISCOVERY_ID } from '../../content/r6GladeHomeContent';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { getWalkableWorldPlayer } from '../player/PlayerEntity';
import { DiscoveryService } from '../discovery/DiscoveryService';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { getBrowserQuestEngine } from '../quests/browserQuestEngine';
import { getBrowserSaveService } from '../save/browserSaveService';
import { HollowTreeStoryService } from '../story/HollowTreeStoryService';
import { getHollowTreeReturnClue } from '../story/ValleyLightsProgress';
import { MOONFLOWER_GLADE_MAP, setMoonflowerGladePlayerSpawn } from '../world/MoonflowerGladeMap';
import { InteractiveMicroLocationScene } from './InteractiveMicroLocationScene';

const NOOK_ART = 'moonflower:nook';
type Picture = Phaser.GameObjects.Image;
const PLAYER_TEXTURE_KEY = 'player-unicorn-hollow-tree-nook';
const NOOK_FLOOR = { x: GAME_WIDTH / 2, y: 393, radiusX: 484, radiusY: 257 } as const;
const FURNITURE = [
  { id: 'memory-shelf', x: 402, y: 318, width: 198, height: 64 },
  { id: 'heart-shelf', x: 868, y: 318, width: 198, height: 64 },
  { id: 'root-table', x: 636, y: 451, width: 146, height: 74 },
] as const;
const MUSHROOM_RING_POSITION = { x: 286, y: 510 } as const;

export class HollowTreeNookScene extends InteractiveMicroLocationScene {
  private story: HollowTreeStoryService | null = null;
  private discoveryService: DiscoveryService | null = null;
  private readonly furniture: { picture: Picture; y: number }[] = [];
  private readonly chimes: Picture[] = [];
  private readonly mushrooms: Picture[] = [];
  private playerSprite?: Phaser.Physics.Arcade.Sprite;
  private heartGlow?: Picture;
  private memoryGlow?: Picture;

  public constructor() {
    super('HollowTreeNookScene');
  }

  public override preload(): void {
    super.preload();
    if (!this.textures.exists(NOOK_ART))
      this.load.atlas(NOOK_ART, '/art/moonflower/nook.webp', '/art/moonflower/nook.json');
  }

  public create(): void {
    const saveService = getBrowserSaveService();
    this.story = new HollowTreeStoryService(saveService, getBrowserQuestEngine());
    this.discoveryService = new DiscoveryService(saveService);
    this.createEnvironment();
    this.initialiseMicroLocation({
      playerTextureKey: PLAYER_TEXTURE_KEY,
      worldBounds: { x: 76, y: 95, width: GAME_WIDTH - 152, height: GAME_HEIGHT - 142 },
      walkableEllipse: NOOK_FLOOR,
      colliders: FURNITURE,
    });
    this.playerSprite = getWalkableWorldPlayer(this)?.sprite;
    this.cameras.main.setBackgroundColor('#342b43');
  }

  public override update(time: number): void {
    super.update(time);
    const player = this.playerSprite;
    if (!player) return;
    for (const { picture, y } of this.furniture) {
      const depth = player.depth + (player.y < y ? 1 : -1);
      if (picture.depth !== depth) picture.setDepth(depth);
    }
  }

  protected getMicroLocationInteractions(): readonly InteractionTarget[] {
    return [
      {
        id: 'interaction:hollow-tree-nook-exit',
        directArea: { width: 232, height: 126 },
        label: 'Moonflower Glade',
        actionLabel: 'Go outside',
        position: { x: GAME_WIDTH / 2, y: GAME_HEIGHT - 88 },
        interactionRadius: 120,
        priority: 30,
        result: { type: 'message', title: 'Exit', message: '' },
      },
      {
        id: 'interaction:hollow-tree-heart-light',
        directArea: { width: 212, height: 200, offsetY: -40 },
        label: 'Heart-light Shelf',
        actionLabel: 'Reach for the glow',
        position: { x: 868, y: 362 },
        interactionRadius: 145,
        priority: 25,
        result: { type: 'message', title: 'Heart-light', message: '' },
      },
      {
        id: 'interaction:hollow-tree-memory-shelf',
        directArea: { width: 212, height: 200, offsetY: -40 },
        label: 'Old little shelf',
        actionLabel: 'Inspect',
        position: { x: 402, y: 362 },
        interactionRadius: 130,
        result: { type: 'message', title: 'Old Shelf', message: '' },
      },
      {
        id: 'interaction:hollow-tree-root-chimes',
        directArea: { width: 136, height: 158, offsetY: -16 },
        label: 'Root chimes',
        actionLabel: 'Listen',
        position: { x: 635, y: 210 },
        interactionRadius: 125,
        result: { type: 'message', title: 'Root Chimes', message: '' },
      },
      {
        id: 'interaction:hollow-tree-mushrooms',
        label: 'Tiny mushroom ring',
        actionLabel: 'Say hello',
        position: MUSHROOM_RING_POSITION,
        interactionRadius: 120,
        result: { type: 'message', title: 'Mushrooms', message: '' },
      },
    ];
  }

  protected activateMicroLocationInteraction(id: string): void {
    if (id === 'interaction:hollow-tree-nook-exit') {
      this.leaveMicroLocation();
      return;
    }
    if (id === 'interaction:hollow-tree-heart-light') {
      const discovered = this.story?.discoverHeartLight();
      const save = getBrowserSaveService().load();
      if (save && this.discoveryService?.hasDiscovery(HOLLOW_TREE_HEART_DISCOVERY_ID)) {
        this.showMicroLocationFeedback(`The Star Jar is yours. ${getHollowTreeReturnClue(save)}`);
        if (discovered && this.heartGlow) this.illuminate(this.heartGlow);
      } else {
        this.showMicroLocationFeedback(
          'The shelf is warm and bright, but the Hollow Tree seems to be waiting for its clues to line up first.',
        );
      }
      return;
    }
    if (id === 'interaction:hollow-tree-memory-shelf') {
      if (this.memoryGlow) this.illuminate(this.memoryGlow);
      this.showMicroLocationFeedback(
        'The shelf has tiny smooth dents shaped like acorns, shells and pebbles. Other valley visitors may have kept treasures here long ago.',
      );
      return;
    }
    if (id === 'interaction:hollow-tree-mushrooms') {
      this.showMicroLocationFeedback(
        'The tiny mushrooms glow one after another, then all wiggle at once. It looks very much like they are saying hello back.',
      );
      this.respond(this.mushrooms, false);
      return;
    }
    this.respond(this.chimes, true);
    this.showMicroLocationFeedback(
      'Three hanging roots tap together: ting, ting, tumm. It is the same gentle rhythm the bridge answered outside.',
    );
  }

  protected leaveMicroLocation(): void {
    const tree = MOONFLOWER_GLADE_MAP.landmarks.find(({ id }) => id === 'hollow-tree');
    if (tree) {
      setMoonflowerGladePlayerSpawn(tree.approach);
    }
    this.scene.start('MoonflowerGladeScene', { returningFromNook: true });
  }

  protected onMicroLocationShutdown(): void {
    this.story = null;
    this.discoveryService = null;
    this.furniture.length = this.chimes.length = this.mushrooms.length = 0;
    this.playerSprite = this.heartGlow = this.memoryGlow = undefined;
  }

  private illuminate(light: Picture): void {
    this.tweens.killTweensOf(light);
    light.setAlpha(0.88);
    this.tweens.add({ targets: light, alpha: 0, duration: 850, ease: 'Sine.Out' });
  }

  private respond(targets: Picture[], hanging: boolean): void {
    const still = isReducedMotionEnabled();
    for (const [index, target] of targets.entries()) {
      this.tweens.killTweensOf(target);
      target.setAngle(0);
      if (!still)
        this.tweens.add({
          targets: target,
          angle: index === 1 ? -13 : 13,
          delay: hanging ? index * 150 : 460,
          duration: 145,
          yoyo: true,
          repeat: 1,
          ease: 'Sine.InOut',
        });
      const light = this.place('starlight', target.x, target.y + (hanging ? 67 : -30), 24)
        .setScale(0.64)
        .setAlpha(0);
      this.tweens.add({
        targets: light,
        alpha: 0.82,
        delay: still ? 0 : index * 150,
        duration: 240,
        yoyo: true,
        onComplete: () => light.destroy(),
      });
    }
  }

  private place(frame: string, x: number, y: number, depth = 0): Picture {
    return this.add
      .image(x, y, NOOK_ART, frame)
      .setName(`hollow-tree-nook:${frame}`)
      .setDepth(depth);
  }

  private createEnvironment(): void {
    this.place('room', GAME_WIDTH / 2, GAME_HEIGHT / 2);
    for (const { id, x, y } of FURNITURE) {
      const picture = this.place(id, x, y - (id === 'root-table' ? 31 : 57), 19);
      this.furniture.push({ picture, y });
    }
    this.heartGlow = this.place('starlight', 868, 262, 22).setAlpha(0);
    this.memoryGlow = this.place('starlight', 402, 269, 22).setAlpha(0);
    for (const [x, y] of [
      [598, 98],
      [635, 115],
      [672, 98],
    ]) {
      this.chimes.push(this.place('root-chimes', x, y, 18).setOrigin(0.5, 0));
    }
    for (const [x, y, size] of [
      [291, 504, 1],
      [263, 519, 0.74],
      [315, 525, 0.63],
    ]) {
      this.mushrooms.push(this.place('mushroom', x, y, 12).setOrigin(0.5, 0.855).setScale(size));
    }
    this.place('exit', GAME_WIDTH / 2, GAME_HEIGHT - 88, 4);
  }
}
