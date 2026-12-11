import Phaser from 'phaser';
import { HOLLOW_TREE_HEART_DISCOVERY_ID } from '../../content/r6GladeHomeContent';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { DiscoveryService } from '../discovery/DiscoveryService';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { getBrowserQuestEngine } from '../quests/browserQuestEngine';
import { getBrowserSaveService } from '../save/browserSaveService';
import { HollowTreeStoryService } from '../story/HollowTreeStoryService';
import { getPipEggStage } from '../story/PipEggArc';
import { MOONFLOWER_GLADE_MAP, setMoonflowerGladePlayerSpawn } from '../world/MoonflowerGladeMap';
import { InteractiveMicroLocationScene } from './InteractiveMicroLocationScene';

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
  private mushroomGlow: Phaser.GameObjects.Arc | null = null;

  public constructor() {
    super('HollowTreeNookScene');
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
    this.cameras.main.setBackgroundColor('#342b43');
  }

  protected getMicroLocationInteractions(): readonly InteractionTarget[] {
    return [
      {
        id: 'interaction:hollow-tree-nook-exit',
        label: 'Moonflower Glade',
        actionLabel: 'Go outside',
        position: { x: GAME_WIDTH / 2, y: GAME_HEIGHT - 88 },
        interactionRadius: 120,
        priority: 30,
        result: { type: 'message', title: 'Exit', message: '' },
      },
      {
        id: 'interaction:hollow-tree-heart-light',
        label: 'Heart-light Shelf',
        actionLabel: 'Reach for the glow',
        position: { x: 868, y: 362 },
        interactionRadius: 145,
        priority: 25,
        result: { type: 'message', title: 'Heart-light', message: '' },
      },
      {
        id: 'interaction:hollow-tree-memory-shelf',
        label: 'Old little shelf',
        actionLabel: 'Inspect',
        position: { x: 402, y: 362 },
        interactionRadius: 130,
        result: { type: 'message', title: 'Old Shelf', message: '' },
      },
      {
        id: 'interaction:hollow-tree-root-chimes',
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
      if (this.story?.discoverHeartLight()) {
        const eggStage = getPipEggStage(getBrowserSaveService().load());
        const message =
          eggStage === 'none'
            ? 'You found the Star Jar. Go outside and talk to Pip in Moonflower Glade to find the egg.'
            : 'You found the Star Jar! Go outside, follow the Sunbeam Village sign and talk to Pip beside the entrance path.';
        this.showMicroLocationFeedback(message);
        this.cameras.main.flash(160, 255, 232, 157, false);
        return;
      }
      this.showMicroLocationFeedback(
        this.discoveryService?.hasDiscovery(HOLLOW_TREE_HEART_DISCOVERY_ID)
          ? getPipEggStage(getBrowserSaveService().load()) === 'none'
            ? 'You found the Star Jar. Talk to Pip in Moonflower Glade to find the egg.'
            : 'The Star Jar is yours. Follow the Sunbeam Village sign outside to meet Pip beside the entrance path.'
          : 'The shelf is warm and bright, but the Hollow Tree seems to be waiting for its clues to line up first.',
      );
      return;
    }
    if (id === 'interaction:hollow-tree-memory-shelf') {
      this.showMicroLocationFeedback(
        'The shelf has tiny smooth dents shaped like acorns, shells and pebbles. Other valley visitors may have kept treasures here long ago.',
      );
      return;
    }
    if (id === 'interaction:hollow-tree-mushrooms') {
      this.showMicroLocationFeedback(
        'The tiny mushrooms glow one after another, then all wiggle at once. It looks very much like they are saying hello back. 🍄✨',
      );
      this.mushroomGlow?.setAlpha(0.78).setScale(1.22);
      this.tweens.add({
        targets: this.mushroomGlow,
        alpha: 0.16,
        scale: 1,
        duration: 900,
        ease: 'Sine.Out',
      });
      this.cameras.main.flash(120, 226, 202, 255, false);
      return;
    }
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
    this.mushroomGlow = null;
  }

  private createEnvironment(): void {
    const { x, y, radiusX, radiusY } = NOOK_FLOOR;
    this.add
      .rectangle(x, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x29231f)
      .setName('hollow-tree-nook:room');
    const floor = this.add.graphics().setName('hollow-tree-nook:timber');
    floor.fillStyle(0x57372c).fillEllipse(x, y - 8, (radiusX + 60) * 2, (radiusY + 34) * 2);
    floor.fillStyle(0x986949).fillEllipse(x, y, (radiusX + 34) * 2, (radiusY + 19) * 2);
    floor.fillStyle(0xbf905d).fillEllipse(x, y + 4, radiusX * 2 + 22, radiusY * 2 + 16);

    // Timber planks, with inset seams that follow the floor edge.
    for (let row = -5; row <= 5; row += 1) {
      const offset = row * 41;
      const span = (radiusX - 8) * Math.sqrt(1 - (offset / radiusY) ** 2);
      floor.lineStyle(3, 0x875936, 0.68).lineBetween(x - span, y + offset, x + span, y + offset);
      floor
        .lineStyle(2, 0xf1bb79, 0.37)
        .lineBetween(x - span + 8, y + offset + 3, x + span - 8, y + offset + 3);
      const join = x + (row % 2 === 0 ? -130 : 160);
      floor.lineStyle(2, 0x8e5d3e, 0.5).lineBetween(join, y + offset + 2, join, y + offset + 40);
    }
    floor.fillStyle(0x754b3a, 0.64).fillEllipse(x, 256, 825, 76);
    floor.fillStyle(0xf9b65d, 0.13).fillEllipse(868, 342, 335, 175);

    const roots = this.add.graphics().setName('hollow-tree-nook:root-lines');
    for (const side of [-1, 1]) {
      for (const [width, colour, shift] of [
        [40, 0x5b3c31, 0],
        [23, 0x9e6d4b, 5],
        [7, 0xcb9460, 11],
      ]) {
        roots.lineStyle(width, colour, 0.94);
        roots.beginPath();
        roots.moveTo(x + side * 265, 116 + shift);
        roots.lineTo(x + side * 422, 178 + shift);
        roots.lineTo(x + side * 502, 279 + shift);
        roots.lineTo(x + side * 518, 403 + shift);
        roots.lineTo(x + side * 470, 510 + shift);
        roots.strokePath();
      }
    }

    for (const item of FURNITURE) {
      const wood = this.add
        .graphics({ x: item.x, y: item.y })
        .setName(`hollow-tree-nook:${item.id}`);
      const left = -item.width / 2;
      const top = -item.height / 2;
      wood.fillStyle(0x52372c, 0.36).fillEllipse(5, 12, item.width + 19, item.height + 15);
      wood.fillStyle(0x5f3b2d).fillRoundedRect(left, top, item.width, item.height, 18);
      wood
        .fillStyle(0x99653d)
        .fillRoundedRect(left + 4, top + 2, item.width - 8, item.height - 17, 15);
      wood.lineStyle(3, 0xc98d54, 0.85).lineBetween(left + 15, top + 13, -left - 14, top + 13);
      wood.lineStyle(2, 0x714934, 0.62).lineBetween(left + 17, 5, -left - 18, 5);
    }

    this.add
      .text(402, 307, '🌰   🪶   🐚', { fontFamily: 'system-ui, sans-serif', fontSize: '25px' })
      .setOrigin(0.5);
    this.add
      .text(636, 435, '🍂', { fontFamily: 'system-ui, sans-serif', fontSize: '24px' })
      .setOrigin(0.5);

    const jar = this.add.graphics({ x: 868, y: 293 });
    jar.fillStyle(0xffc67c, 0.3).fillEllipse(0, 12, 84, 62);
    jar.fillStyle(0xffda91).fillRoundedRect(-14, -11, 28, 31, 7);
    jar.fillStyle(0x684836).fillRoundedRect(-17, -15, 34, 7, 3);
    jar.fillStyle(0xfff1b9).fillCircle(0, 4, 8);
    this.add.text(868, 296, '✦', { color: '#7e4e31', fontSize: '15px' }).setOrigin(0.5);
    this.add
      .text(635, 192, '♪   ♫   ♪', { color: '#ffe2a8', fontSize: '23px' })
      .setOrigin(0.5)
      .setName('hollow-tree-nook:root-chimes');

    for (const [mushroomX, mushroomY, size] of [
      [296, 506, 27],
      [271, 517, 18],
      [972, 503, 27],
    ]) {
      this.add
        .text(mushroomX, mushroomY, '🍄', {
          fontFamily: 'system-ui, sans-serif',
          fontSize: `${size}px`,
        })
        .setOrigin(0.5);
    }
    this.mushroomGlow = this.add.circle(
      MUSHROOM_RING_POSITION.x,
      MUSHROOM_RING_POSITION.y,
      38,
      0xffc071,
      0.16,
    );

    const exit = this.add.graphics({ x, y: GAME_HEIGHT - 80 }).setName('hollow-tree-nook:exit');
    exit.fillStyle(0x704a36).fillRoundedRect(-101, -29, 202, 48, 19);
    exit.fillStyle(0x9a6844).fillRoundedRect(-89, -23, 178, 34, 13);
    exit.lineStyle(3, 0xdbab6b).lineBetween(-69, 9, 69, 9);
    this.add
      .text(x, GAME_HEIGHT - 81, '↓  Moonflower Glade', {
        color: '#fff4d8',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
  }
}
