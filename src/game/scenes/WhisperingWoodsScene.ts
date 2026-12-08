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
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { PlayerEntity } from '../player/PlayerEntity';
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
  WOODS_CUP_PATH,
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
    this.player = new PlayerEntity(this, map.playerSpawn.x, map.playerSpawn.y, PLAYER_TEXTURE_KEY);
    this.player.setDisplaySize(112, 92);
    this.physics.add.collider(this.player.sprite, blockers);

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
    this.cameras.main.startFollow(this.player.sprite, true, 0.11, 0.11);
    this.cameras.main.setDeadzone(260, 150);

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
    const { sprite } = this.player;
    sprite.setDepth(worldDepthForY(sprite.y, 0.5));
    const door = WOODS_CUP_DOOR.position;
    // Leave room above the doorway for its sign as the player approaches from the path.
    const distanceToDoor = Phaser.Math.Distance.Between(sprite.x, sprite.y, door.x, door.y);
    const doorFraming = Phaser.Math.Clamp((395 - distanceToDoor) / 170, 0, 1);
    const lift = Phaser.Math.Clamp(sprite.y - door.y + 18, 0, 130);
    this.cameras.main.setFollowOffset(0, doorFraming * lift);
    this.tryUnlockDiscoveries();
  }

  private createEnvironment(): void {
    const map = WHISPERING_WOODS_MAP;
    this.add.rectangle(map.width / 2, map.height / 2, map.width, map.height, 0x315f52).setDepth(0);
    this.add.circle(760, 610, 710, 0x477a66, 0.34).setDepth(1);
    this.add.circle(1900, 1540, 760, 0x254b44, 0.3).setDepth(1);
    this.add.circle(2860, 790, 660, 0x3f705c, 0.32).setDepth(1);
    this.createPaths();
    this.createTrees();
    this.createRaceHubDoor();
    this.createMooncaps();
    this.createGlowfernArch();
    this.createNavigationLights();
    this.createAmbientMotes();
  }

  private createPaths(): void {
    const path = this.add.graphics().setDepth(2);
    path.lineStyle(132, 0x866f57, 0.82);
    path.beginPath();
    path.moveTo(100, 1090);
    path.lineTo(720, 1090);
    path.lineTo(1230, 980);
    path.lineTo(1680, 1110);
    path.lineTo(2090, 1080);
    path.lineTo(2530, 930);
    path.lineTo(2940, 820);
    path.strokePath();
    const [junction, doorstep] = WOODS_CUP_PATH.points;
    path.lineStyle(WOODS_CUP_PATH.width, 0x7b684f, 0.62);
    path.beginPath();
    path.moveTo(junction.x, junction.y);
    path.lineTo(doorstep.x, doorstep.y);
    path.strokePath();
    path.lineStyle(54, 0x7b684f, 0.62);
    path.beginPath();
    path.moveTo(2170, 1050);
    path.lineTo(2340, 1320);
    path.lineTo(2810, 1590);
    path.lineTo(WOODS_BEACH_PASSAGE.deckStart, WOODS_BEACH_PASSAGE.threshold.y);
    path.strokePath();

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
    const door = this.add
      .graphics({ x, y })
      .setName('woods-cup-door')
      .setDepth(worldDepthForY(y - 18));
    door.fillStyle(0x1c3835, 0.37).fillEllipse(0, 3, 213, 46);
    door.fillStyle(0x3f5843).fillEllipse(0, -157, 214, 90);
    door.fillStyle(0x76985f).fillEllipse(-20, -159, 130, 55);
    door.fillStyle(0x493b38).fillRoundedRect(-82, -151, 164, 147, 59);
    door.fillStyle(0x8c694d).fillRoundedRect(-70, -141, 140, 133, 49);
    door.fillStyle(0x37534e).fillRoundedRect(-54, -124, 108, 114, 38);
    door.lineStyle(3, 0x537466, 0.75).lineBetween(0, -117, 0, -13);
    door.fillStyle(0xffe095).fillCircle(19, -55, 5);
    for (const side of [-1, 1]) {
      door.fillStyle(0xfbd480, 0.28).fillCircle(side * 68, -49, 18);
      door.fillStyle(0xffe4a1).fillRoundedRect(side * 68 - 6, -58, 12, 17, 4);
    }
    door.fillStyle(0x9c866a).fillRoundedRect(-89, -14, 178, 18, 7);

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
      {
        id: 'interaction:woods-cup-door',
        label: WOODS_CUP_HUB_TITLE,
        actionLabel: 'Enter Race Hub',
        actionKind: 'enter',
        position: WOODS_CUP_DOOR.position,
        approachPosition: WOODS_CUP_DOOR.returnPoint,
        interactionRadius: 122,
        priority: 25,
        directArea: { width: 184, height: 150, offsetY: -58 },
        result: { type: 'callback', activate: () => void this.enterRaceHub() },
      },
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
      const trunk = this.add.rectangle(0, -55, 42, 110, 0x5f4a3d, 1);
      const left = this.add.circle(-38, -120, 86, 0x244a3d, 1);
      const right = this.add.circle(48, -118, 94, 0x2d5948, 1);
      const top = this.add.circle(5, -185, 98, 0x376a55, 1);
      this.add
        .container(x, y, [trunk, left, right, top])
        .setScale(scale)
        .setDepth(worldDepthForY(y, 0.3));
    }
  }

  private createMooncaps(): void {
    for (const [x, y] of [
      [1100, 600],
      [1160, 655],
      [1230, 610],
      [1280, 675],
    ] as const) {
      this.add.ellipse(x, y, 54, 28, 0xc7ddf0, 0.95).setDepth(worldDepthForY(y, 0.1));
      this.add.circle(x, y - 5, 30, 0xdff6ff, 0.16).setDepth(worldDepthForY(y, 0.05));
    }
  }

  private createGlowfernArch(): void {
    const roots = this.add.graphics().setDepth(worldDepthForY(1080, 0.15));
    roots.lineStyle(28, 0x66503d, 1);
    roots.beginPath();
    roots.moveTo(1875, 1160);
    roots.lineTo(1910, 1035);
    roots.lineTo(1980, 975);
    roots.lineTo(2050, 1035);
    roots.lineTo(2085, 1160);
    roots.strokePath();
    for (const [x, y] of [
      [1894, 1100],
      [1916, 1052],
      [2045, 1052],
      [2068, 1098],
    ] as const) {
      this.add
        .text(x, y, '🌿', { fontFamily: 'system-ui, sans-serif', fontSize: '32px' })
        .setOrigin(0.5)
        .setDepth(worldDepthForY(1080, 0.25));
    }
  }

  private createNavigationLights(): void {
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
      this.add.circle(x, y, 11, 0xcaf5a7, 0.75).setDepth(6);
      this.add.circle(x, y, 28, 0xb4ef9d, 0.1).setDepth(5);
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
      const symbol =
        spot.discoveryId === MOONCAP_GROVE_DISCOVERY_ID
          ? '🍄'
          : spot.discoveryId === GLOWFERN_ARCH_DISCOVERY_ID
            ? '🌿'
            : '✦';
      const glow = this.add.circle(0, 0, 42, 0xb9f3bc, 0.16);
      const icon = this.add
        .text(0, 0, symbol, { fontFamily: 'system-ui, sans-serif', fontSize: '38px' })
        .setOrigin(0.5);
      const marker = this.add
        .container(spot.position.x, spot.position.y, [glow, icon])
        .setDepth(worldDepthForY(spot.position.y, 0.4));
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
    this.add
      .text(GAME_WIDTH / 2, 24, 'Whispering Woods', {
        color: '#e9f5df',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '27px',
        fontStyle: 'bold',
        backgroundColor: '#24483fe8',
        padding: { x: 18, y: 9 },
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(115);
    this.add
      .text(GAME_WIDTH / 2, 72, 'The little green lights always follow a safe path.', {
        color: '#dcefd5',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '16px',
        backgroundColor: '#24483fd9',
        padding: { x: 12, y: 6 },
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(115);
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
