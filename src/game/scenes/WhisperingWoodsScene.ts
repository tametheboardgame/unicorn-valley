import { createBranchSign } from '../world/BranchWaymarks';
import {
  revealUnderstory,
  woodFloor,
  woodPiece,
  woodTree,
  woodTrail,
  woodsHub,
  fernArch,
  mushroom,
} from '../world/WoodsArt';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { pipkin } from '../../content/valleyCritters';
import { preloadCritter, visitCritter } from '../world/ValleyCritter';
import Phaser from 'phaser';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import {
  GLOWFERN_ARCH_DISCOVERY_ID,
  MOONCAP_GROVE_DISCOVERY_ID,
  WHISPERING_WOODS_REGION_DISCOVERY_ID,
} from '../../content/r5WhisperingWoods';
import type { DiscoveryId } from '../../content/contentTypes';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import { GAME_WIDTH } from '../config/gameConstants';
import { DiscoveryService } from '../discovery/DiscoveryService';
import { InputController } from '../input/InputController';
import { KeyboardInputAdapter } from '../input/KeyboardInputAdapter';
import { PointerTouchInputAdapter } from '../input/PointerTouchInputAdapter';
import { shouldShowTouchMovementPad, TouchMovementPad } from '../input/TouchMovementPad';
import { createWalkThroughDoorTarget } from '../interaction/createWalkThroughDoorTarget';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { PlayerEntity } from '../player/PlayerEntity';
import { followExplorationPlayer } from '../world/ExplorationCamera';
import { parseUnicornAppearance } from '../player/UnicornAppearance';
import { createUnicornAppearanceTexture } from '../player/UnicornAppearanceRenderer';
import { DEFAULT_PLAYER_SPEED, resolvePlayerMovement } from '../player/PlayerMovement';
import { createRacePlate } from '../racing/RaceInterface';
import { getBrowserSaveService } from '../save/browserSaveService';
import { saveLocationCheckpoint } from '../save/saveLocationCheckpoint';
import { worldDepthForY } from '../world/WorldDepth';
import {
  WHISPERING_WOODS_LOCATION_ID,
  WHISPERING_WOODS_MAP,
  WOODS_BEACH_PASSAGE,
  WOODS_CUP_DOOR,
  WOODS_CUP_HUB_TITLE,
} from '../world/WhisperingWoodsMap';
import { ensureSceneRegistered } from './SceneManifest';

const COLLISION_TEXTURE_KEY = 'whispering-woods-collision-pixel';
const PLAYER_TEXTURE_KEY = 'player-unicorn-whispering-woods';
const WOODS_VISITED_FLAG = 'flag:visited-whispering-woods';

export class WhisperingWoodsScene extends Phaser.Scene {
  private readonly audio = getVerticalSliceAudio();
  private inputController: InputController | null = null;
  private pointerInput: PointerTouchInputAdapter | null = null;
  private touchMovementPad: TouchMovementPad | null = null;
  private player: PlayerEntity | null = null;
  private openingRaceHub = false;
  private discoveryService: DiscoveryService | null = null;
  private feedbackText: Phaser.GameObjects.Text | null = null;
  private feedbackTimer: Phaser.Time.TimerEvent | null = null;
  private readonly discoveryMarkers = new Map<DiscoveryId, Phaser.GameObjects.Container>();

  public constructor() {
    super('WhisperingWoodsScene');
  }

  public preload(): void {
    preloadCritter(this, pipkin);
    preloadPaintedUnicornArt(this);
  }

  public create(): void {
    this.createEnvironment();
    this.ensureCollisionTexture();

    const saveService = getBrowserSaveService();
    const save = saveLocationCheckpoint(saveService, WHISPERING_WOODS_LOCATION_ID);
    this.discoveryService = new DiscoveryService(saveService);
    const firstVisit = !this.discoveryService.hasDiscovery(WHISPERING_WOODS_REGION_DISCOVERY_ID);
    if (firstVisit) {
      this.discoveryService.unlockDiscovery(
        WHISPERING_WOODS_REGION_DISCOVERY_ID,
        WOODS_VISITED_FLAG,
      );
    }

    const appearance = parseUnicornAppearance(save.profile.appearance);
    createUnicornAppearanceTexture(this, PLAYER_TEXTURE_KEY, appearance);
    const map = WHISPERING_WOODS_MAP;
    this.physics.world.setBounds(
      map.margin,
      map.margin,
      map.width - map.margin * 2,
      map.height - map.margin * 2,
    );

    const blockers = this.createCollisionMap();
    this.player = new PlayerEntity(
      this,
      map.playerSpawn.x,
      map.playerSpawn.y,
      PLAYER_TEXTURE_KEY,
      map,
    );
    this.player.setDisplaySize(112, 92);
    this.physics.add.collider(this.player.sprite, blockers);
    visitCritter(this, this.player.sprite, this.discoveryService, pipkin);

    this.pointerInput = new PointerTouchInputAdapter();
    this.inputController = new InputController([new KeyboardInputAdapter(this), this.pointerInput]);
    if (
      shouldShowTouchMovementPad(
        globalThis.navigator?.maxTouchPoints ?? 0,
        'ontouchstart' in globalThis,
      )
    ) {
      this.touchMovementPad = new TouchMovementPad(this, this.pointerInput);
    }

    this.registerRaceHubDoor();
    this.createDiscoveryMarkers();
    this.createHud();
    this.cameras.main.setBackgroundColor('#294f48');
    this.cameras.main.setBounds(0, 0, map.width, map.height);
    followExplorationPlayer(this, this.player.sprite);

    this.audio.enterScene(this.scene.key);
    this.input.once('pointerdown', () => void this.audio.unlock());
    this.input.keyboard?.once('keydown', () => void this.audio.unlock());
    if (firstVisit) {
      this.showFeedback('New place discovered!\nWhispering Woods 🌲✨');
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.shutdown());
  }

  public update(time: number): void {
    if (!this.inputController || !this.player) {
      return;
    }

    this.inputController.update();
    if (this.inputController.justPressed('BACK')) {
      this.scene.start('TitleScene');
      return;
    }

    this.player.applyMovement(
      resolvePlayerMovement(
        this.inputController.getAxis('MOVE_X'),
        this.inputController.getAxis('MOVE_Y'),
        DEFAULT_PLAYER_SPEED,
        this.player.getFacing(),
      ),
    );
    this.player.updatePresentation(time);
    revealUnderstory(this, this.player.sprite);
    const { sprite } = this.player;
    sprite.setDepth(worldDepthForY(sprite.y, 0.5));
    this.tryUnlockDiscoveries();
  }

  private createEnvironment(): void {
    const map = WHISPERING_WOODS_MAP;
    this.add.rectangle(map.width / 2, map.height / 2, map.width, map.height, 0x266351).setDepth(0);
    const floor = this.add.graphics().setName('woods:forest-floor').setDepth(1);
    for (const [x, y, width, height, colour] of [
      [700, 590, 1190, 700, 0x62866a],
      [1350, 1360, 1350, 700, 0x456b52],
      [2140, 1540, 1430, 780, 0x21483f],
      [2830, 780, 1120, 780, 0x617d5b],
    ]) {
      floor.fillStyle(colour, 0.19).fillEllipse(x, y, width, height);
      floor.fillStyle(colour, 0.28).fillEllipse(x - 54, y + 36, width * 0.71, height * 0.62);
    }
    woodFloor(this);
    this.createBoardwalk();
    this.createTrees();
    this.createRaceHubDoor();
    this.createMooncaps();
    woodPiece(this, 'arch', 1980, 1023, 360, 280, fernArch, worldDepthForY(1080, 0.15));
    this.createNavigationLights();
    createBranchSign(this, 'lantern-clearing');
    if (!isReducedMotionEnabled()) this.createAmbientMotes();
  }

  private createBoardwalk(): void {
    // A timber walkway begins at the forest edge and continues into Beach.
    const deck = this.add.graphics().setDepth(3.1).setName('woods-beach-passage-boardwalk');
    const { deckStart, deckEnd, deckWidth, threshold } = WOODS_BEACH_PASSAGE;
    const top = threshold.y - deckWidth / 2;
    deck
      .fillStyle(0xa78b6a)
      .fillRect(deckStart - 7, top - 7, deckEnd - deckStart + 14, deckWidth + 14);
    deck.fillStyle(0xc9a581).fillRect(deckStart, top, deckEnd - deckStart, deckWidth);
    for (let x = deckStart + 13; x < deckEnd; x += 25) {
      deck.lineStyle(2, 0x9d7c64, 0.72).lineBetween(x, top + 4, x, top + deckWidth - 4);
      deck.lineStyle(2, 0xf1d1a4, 0.65).lineBetween(x + 4, top + 4, x + 4, top + deckWidth - 4);
      deck.fillStyle(0x8c7462, 0.7).fillCircle(x, top + 12, 2);
      deck.fillCircle(x, top + deckWidth - 12, 2);
    }
  }

  private createRaceHubDoor(): void {
    const { x, y } = WOODS_CUP_DOOR.position;
    const door = woodPiece(
      this,
      'race-lodge',
      x,
      y - 110,
      378,
      282,
      woodsHub,
      worldDepthForY(y - 18),
    ).setName('woods-cup-door');
    const sign = createRacePlate(this, x, y - WOODS_CUP_DOOR.signHeight, 250, 37, 'plum', 17)
      .setName('woods-cup-door:sign')
      .setDepth(door.depth + 1);
    sign.add(
      this.add
        .text(0, 0, WOODS_CUP_HUB_TITLE, {
          color: '#fff8ed',
          fontFamily: 'system-ui, sans-serif',
          fontStyle: 'bold',
          fontSize: '17px',
        })
        .setOrigin(0.5),
    );
  }

  private registerRaceHubDoor(): void {
    getSceneInteractionRegistry(this).replaceOwnerTargets('woods-cup-door', [
      createWalkThroughDoorTarget({
        id: 'interaction:woods-cup-door',
        label: WOODS_CUP_HUB_TITLE,
        actionLabel: 'Enter Race Hub',
        position: WOODS_CUP_DOOR.walkThrough,
        priority: 25,
        directArea: { width: 184, height: 150, offsetY: -99 },
        result: { type: 'callback', activate: () => void this.enterRaceHub() },
      }),
    ]);
  }

  private async enterRaceHub(): Promise<void> {
    if (this.openingRaceHub) return;
    this.openingRaceHub = true;
    try {
      await ensureSceneRegistered(this.game, 'WoodsCupEntryScene');
      if (this.scene.isActive()) this.scene.start('WoodsCupEntryScene');
    } catch {
      if (this.scene.isActive()) this.showFeedback('The Race Hub could not open. Try again.');
    } finally {
      this.openingRaceHub = false;
    }
  }

  private createTrees(): void {
    const trees = [
      [520, 510, 1.18],
      [820, 420, 1.05],
      [1390, 430, 1.2],
      [1660, 1490, 1.15],
      [2140, 1810, 1.08],
      [2690, 540, 1.22],
      [3070, 1190, 1.1],
      [720, 1760, 1.12],
      ...WOODS_BEACH_PASSAGE.trees.map(({ x, y }) => [x, y, 1.16] as const),
    ] as const;
    for (const [x, y, scale] of trees) {
      woodTree(this, x, y, scale);
    }
  }

  private createMooncaps(): void {
    for (const [x, y] of [
      [1100, 600],
      [1160, 655],
      [1230, 610],
      [1280, 675],
    ] as const) {
      woodPiece(
        this,
        'mooncap-' + x,
        x,
        y - 20,
        118,
        116,
        (p) => mushroom(p, 59, 94, 1.21, x % 3 === 0 ? 0 : 1),
        worldDepthForY(y, 0.1),
      );
    }
  }

  private createNavigationLights(): void {
    // Bridge the long gap between the first two lights on the Brook path.
    woodPiece(
      this,
      'guides',
      744,
      1018,
      300,
      92,
      (p) => {
        for (const [x, y, size] of [
          [40, 58, 0.58],
          [102, 37, 0.74],
          [175, 51, 0.9],
          [257, 36, 1],
        ]) {
          p.c.save();
          p.c.translate(x, y);
          p.c.scale(size, size);
          p.glow(0, 1, 35, '#c3ff61cc');
          p.oval(-6, -8, 10, 4, '#fffee4', '#31575b', 1.5, 0.52);
          p.oval(2, -9, 8, 4, '#ccffe9', '#31575b', 1.5, -1.04);
          p.oval(0, 1, 9, 6, '#e6ff7b', '#366052', 1.7, -0.32);
          p.oval(7, -2, 4, 4, '#275351');
          p.star(-2, 1, 6, '#fffdea');
          p.star(-23, 7, 4, '#f5ffae');
          p.c.restore();
        }
      },
      3.8,
    ).setName('region-world-guidance');
    for (const [x, y] of [
      [520, 1065],
      [980, 1000],
      [1144, 850],
      [1216, 738],
      [1450, 1030],
      [1880, 1090],
      [2300, 1010],
      [2700, 890],
    ] as const) {
      woodTrail(this, x, y);
    }
  }

  private createAmbientMotes(): void {
    const positions = [
      [890, 760],
      [1500, 720],
      [1820, 1260],
      [2440, 700],
      [2840, 1380],
    ] as const;
    for (const [index, [x, y]] of positions.entries()) {
      const mote = this.add
        .circle(x, y, 5, index % 2 === 0 ? 0xd8f7ae : 0xc6eaff, 0.72)
        .setDepth(16);
      this.tweens.add({
        targets: mote,
        y: y - 24,
        alpha: { from: 0.25, to: 0.9 },
        duration: 1200 + index * 130,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.InOut',
      });
    }
  }

  private createDiscoveryMarkers(): void {
    if (!this.discoveryService) {
      return;
    }
    for (const spot of WHISPERING_WOODS_MAP.discoverySpots) {
      if (this.discoveryService.hasDiscovery(spot.discoveryId)) {
        continue;
      }
      const icon = woodPiece(this, 'discovery', 0, -26, 86, 80, (p) => {
        p.glow(43, 40, 38, '#e8fda598');
        p.star(43, 39, 16);
        p.star(21, 55, 6);
      });
      const marker = this.add
        .container(spot.position.x, spot.position.y, [icon])
        .setDepth(worldDepthForY(spot.position.y, 0.4));
      if (!isReducedMotionEnabled())
        this.tweens.add({
          targets: marker,
          scale: { from: 0.94, to: 1.08 },
          duration: 1050,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.InOut',
        });
      this.discoveryMarkers.set(spot.discoveryId, marker);
    }
  }

  private tryUnlockDiscoveries(): void {
    if (!this.player || !this.discoveryService) {
      return;
    }
    for (const spot of WHISPERING_WOODS_MAP.discoverySpots) {
      const marker = this.discoveryMarkers.get(spot.discoveryId);
      if (!marker) {
        continue;
      }
      const distance = Phaser.Math.Distance.Between(
        this.player.sprite.x,
        this.player.sprite.y,
        spot.position.x,
        spot.position.y,
      );
      if (distance > spot.collectionRadius) {
        continue;
      }
      this.discoveryService.unlockDiscovery(spot.discoveryId);
      marker.destroy(true);
      this.discoveryMarkers.delete(spot.discoveryId);
      this.audio.playSfx('discovery');
      this.showFeedback(`New discovery!\n${spot.label} ✨`);
      return;
    }
  }

  private createCollisionMap(): Phaser.Physics.Arcade.StaticGroup {
    const group = this.physics.add.staticGroup();
    for (const collider of WHISPERING_WOODS_MAP.colliders) {
      const blocker = group.create(
        collider.x,
        collider.y,
        COLLISION_TEXTURE_KEY,
      ) as Phaser.Physics.Arcade.Image;
      blocker.setDisplaySize(collider.width, collider.height).setVisible(false).refreshBody();
    }
    return group;
  }

  private ensureCollisionTexture(): void {
    if (this.textures.exists(COLLISION_TEXTURE_KEY)) {
      return;
    }
    const graphics = this.add.graphics();
    graphics.fillStyle(0xffffff, 1);
    graphics.fillRect(0, 0, 2, 2);
    graphics.generateTexture(COLLISION_TEXTURE_KEY, 2, 2);
    graphics.destroy();
  }

  private createHud(): void {
    this.feedbackText = this.add
      .text(GAME_WIDTH / 2, 118, '', {
        color: '#38594e',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        align: 'center',
        backgroundColor: '#efffeeea',
        padding: { x: 18, y: 12 },
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(122)
      .setVisible(false);
  }

  private showFeedback(message: string): void {
    this.feedbackTimer?.destroy();
    this.feedbackText?.setText(message).setVisible(true);
    this.feedbackTimer = this.time.delayedCall(3800, () => {
      this.feedbackText?.setVisible(false);
      this.feedbackTimer = null;
    });
  }

  private shutdown(): void {
    getSceneInteractionRegistry(this).clearOwner('woods-cup-door');
    this.audio.leaveScene(this.scene.key);
    this.feedbackTimer?.destroy();
    this.touchMovementPad?.destroy();
    this.inputController?.destroy();
    this.player?.destroy();
    for (const marker of this.discoveryMarkers.values()) {
      marker.destroy(true);
    }
    this.discoveryMarkers.clear();
    this.feedbackTimer = null;
    this.touchMovementPad = null;
    this.inputController = null;
    this.pointerInput = null;
    this.player = null;
    this.discoveryService = null;
    this.feedbackText = null;
  }
}
