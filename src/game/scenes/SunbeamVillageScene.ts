import {
  createHighStreet,
  streetGround,
  preloadStreet,
  villagePicture,
} from '../world/SunbeamStreet';

import { AREAS } from '../../content/everhorn';
import Phaser from 'phaser';
import { WILLOW_GARDEN_PLANTED_FLAG } from '../../content/r2Quests';
import { gameEventBus } from '../events/GameEventBus';
import { moonflowerArt, preloadMoonflowers } from '../world/MoonflowerArt';
import { varieties } from '../world/MoonflowerCycle';
import { PEBBLE_FOUNTAIN_REPAIRED_FLAG } from '../../content/r4PebbleStory';
import { chessInlay, chessSign, candyPin, villageFlowers } from '../world/SunbeamDetails';
import { getWorldConversationPresenter } from '../dialogue/WorldConversationPresenter';
import { InputController } from '../input/InputController';
import { KeyboardInputAdapter } from '../input/KeyboardInputAdapter';
import { PointerTouchInputAdapter } from '../input/PointerTouchInputAdapter';
import { shouldShowTouchMovementPad, TouchMovementPad } from '../input/TouchMovementPad';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { registerSunbeamVillageInteractions } from '../interaction/SunbeamVillageInteractions';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import { PlayerEntity } from '../player/PlayerEntity';
import { followExplorationPlayer } from '../world/ExplorationCamera';
import { DEFAULT_PLAYER_SPEED, resolvePlayerMovement } from '../player/PlayerMovement';
import { parseUnicornAppearance } from '../player/UnicornAppearance';
import { createUnicornAppearanceTexture } from '../player/UnicornAppearanceRenderer';
import { getBrowserSaveService } from '../save/browserSaveService';
import { saveLocationCheckpoint } from '../save/saveLocationCheckpoint';
import type { SaveGame } from '../save/saveSchema';
import { getValleyLightsEggClue } from '../story/PipEggArc';
import { resolvePipPresence } from '../world/CoreNpcPresenceService';
import { isWillowGardenPlanted } from '../story/WillowMoonflowersStory';
import { hoofShadow } from '../population/ResidentPresentation';
import { followUnicornNameTag } from '../ui/CharacterNameTag';
import { createSunbeamVillageProductionPresentation } from '../visual/EnvironmentProductionPresentationManager';
import { preloadPaintedPipArt } from '../visual/PipSpriteAsset';
import {
  resolveSunbeamShopRoofAnchor,
  SUNBEAM_VILLAGE_LAYERS,
  SUNBEAM_VILLAGE_LAYOUT,
} from '../world/SunbeamVillageLayout';
import { SUNBEAM_VILLAGE_LOCATION_ID, SUNBEAM_VILLAGE_MAP } from '../world/SunbeamVillageMap';
import { SceneryGroup } from '../world/WorldScenery';
import { villageScenery } from '../world/VillageScenery';
import { worldDepthForY } from '../world/WorldDepth';

const COLLISION_TEXTURE_KEY = 'village-collision-pixel';
// The strings lie on the front of the tree crowns. A traveller on this
// side of the trees should stand in front of both crowns and pennants.
const canopyDepth = (y: number) => worldDepthForY(y + 56, -0.7);
const SAVED_PLAYER_TEXTURE_KEY = 'player-unicorn-village';

export class SunbeamVillageScene extends Phaser.Scene {
  private inputController: InputController | null = null;
  private pointerInput: PointerTouchInputAdapter | null = null;
  private touchMovementPad: TouchMovementPad | null = null;
  private player: PlayerEntity | null = null;
  private collisionGroup: Phaser.Physics.Arcade.StaticGroup | null = null;

  public constructor() {
    super('SunbeamVillageScene');
  }

  public preload(): void {
    preloadPaintedUnicornArt(this);
    preloadPaintedPipArt(this);
    preloadMoonflowers(this);
    preloadStreet(this);
  }

  public create(): void {
    const save = saveLocationCheckpoint(getBrowserSaveService(), SUNBEAM_VILLAGE_LOCATION_ID);
    this.createEnvironment(save);
    const stopWatchingGarden = gameEventBus.on('WORLD_FLAG_CHANGED', ({ flagId, value }) => {
      if (!value || flagId !== WILLOW_GARDEN_PLANTED_FLAG) return;
      this.children.getByName('sunbeam-composition:willow-garden')?.destroy();
      this.createWillowGarden(true);
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopWatchingGarden);
    this.ensureCollisionTexture();

    const appearance = parseUnicornAppearance(save.profile.appearance);
    createUnicornAppearanceTexture(this, SAVED_PLAYER_TEXTURE_KEY, appearance);

    const map = SUNBEAM_VILLAGE_MAP;
    this.physics.world.setBounds(
      map.margin,
      map.margin,
      map.width - map.margin * 2,
      map.height - map.margin,
    );

    this.collisionGroup = this.createCollisionMap();
    this.player = new PlayerEntity(
      this,
      map.playerSpawn.x,
      map.playerSpawn.y,
      SAVED_PLAYER_TEXTURE_KEY,
      map,
    );
    this.player.setDisplaySize(112, 92);
    this.followHooves(this.player.sprite);
    this.physics.add.collider(this.player.sprite, this.collisionGroup);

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
    const camera = this.cameras.main;
    camera.setBackgroundColor('#f3d98e');
    camera.setBounds(0, 0, map.width, map.height);
    followExplorationPlayer(this, this.player.sprite);

    registerSunbeamVillageInteractions(this);
    void this.createPipStoryHandoff(save);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.touchMovementPad?.destroy();
      this.touchMovementPad = null;
      this.inputController?.destroy();
      this.inputController = null;
      this.pointerInput = null;
      this.player?.destroy();
      this.player = null;
      this.collisionGroup = null;
    });
  }

  private async createPipStoryHandoff(save: SaveGame): Promise<void> {
    if (resolvePipPresence(save).area !== 'sunbeam-village') return;

    let active = true;
    const cancel = () => {
      active = false;
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cancel);
    const art = await import('../visual/CoreNpcProductionArt').catch(() => null);
    this.events.off(Phaser.Scenes.Events.SHUTDOWN, cancel);
    if (!art || !active) return;

    const approach = SUNBEAM_VILLAGE_LAYOUT.entrances.moonflowerGlade.approach;
    const position = { x: approach.x + 135, y: approach.y - 32 };
    const pip = art
      .createCoreNpcSprite(this, 'pip', position.x, position.y, 'world', 'happy')
      .setDisplaySize(92, 74)
      .setDepth(worldDepthForY(position.y));
    followUnicornNameTag(pip, 'Pip', 0xffd58f);
    getSceneInteractionRegistry(this).replaceOwnerTargets('sunbeam-pip-lights', [
      {
        id: 'interaction:sunbeam-pip-lights',
        label: 'Pip',
        actionLabel: 'Talk',
        actionKind: 'talk',
        position,
        interactionRadius: 116,
        priority: 24,
        directArea: { width: 108, height: 90, offsetY: -26 },
        result: {
          type: 'callback',
          activate: () => {
            const message = getValleyLightsEggClue(getBrowserSaveService().load());
            if (message) {
              getWorldConversationPresenter().startShort(this, 'character:pip', 'Pip', message);
            }
          },
        },
      },
    ]);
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

    const movement = resolvePlayerMovement(
      this.inputController.getAxis('MOVE_X'),
      this.inputController.getAxis('MOVE_Y'),
      DEFAULT_PLAYER_SPEED,
      this.player.getFacing(),
    );
    this.player.applyMovement(movement);
    this.player.updatePresentation(time);
  }

  private followHooves(sprite: Phaser.GameObjects.Sprite) {
    const shade = hoofShadow(sprite).setName('sunbeam-player:contact');
    const offset = shade.y - sprite.y;
    const follow = () => {
      shade
        .setPosition(sprite.x, sprite.y + offset)
        .setDepth(worldDepthForY(sprite.y, 0.35))
        .setVisible(sprite.visible)
        .setAlpha(sprite.alpha);
    };
    follow();
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, follow);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      this.events.off(Phaser.Scenes.Events.POST_UPDATE, follow),
    );
  }

  private createEnvironment(save: SaveGame): void {
    this.createPlaza();
    streetGround(this);
    this.createChessPlaza();
    this.createVillageBoundaryFence();
    this.createVillageLandscaping();

    createHighStreet(this);
    this.createVillageBunting();
    this.createFountain(save.world.flags[PEBBLE_FOUNTAIN_REPAIRED_FLAG] === true);
    this.createWillowGarden(isWillowGardenPlanted(save));

    this.createUnicornPlayground();
    this.createEntrances();

    // Sunbeam's production detail is now composed by the scene itself instead of being injected
    // later by the global environment manager. This keeps one lifecycle authority for H3 work.
    createSunbeamVillageProductionPresentation(this);
  }

  private createPlaza(): void {
    const { centre, height } = SUNBEAM_VILLAGE_LAYOUT.plaza;
    const createMarker = (x: number, y: number, scale = 1, name = 'plaza-marker') => {
      villagePicture(this, 'lamp', x, y - 12)
        .setName(`sunbeam-composition:${name}`)
        .setScale(scale)
        .setDepth(SUNBEAM_VILLAGE_LAYERS.plaza + 0.1);
    };
    for (const [x, y] of [
      [centre.x - 255, centre.y - 118],
      [centre.x - 255, centre.y + 118],
      [centre.x + 255, centre.y - 118],
      [centre.x + 255, centre.y + 118],
    ] as const) {
      createMarker(x, y);
    }

    const twinkleConnection = SUNBEAM_VILLAGE_LAYOUT.pathNetwork.shopBranches[1][0];
    createMarker(twinkleConnection.x - 68, centre.y - height / 2 + 27, 0.72, 'twinkle-marker:left');
    createMarker(
      twinkleConnection.x + 68,
      centre.y - height / 2 + 27,
      0.72,
      'twinkle-marker:right',
    );
  }

  private createChessPlaza(): void {
    const { centre, width, height, table, sign, seating } = SUNBEAM_VILLAGE_LAYOUT.chessPlaza;
    villagePicture(this, 'square', centre.x, centre.y)
      .setDisplaySize(width + 20, height + 14)
      .setName('sunbeam-composition:chess-plaza:ground')
      .setDepth(SUNBEAM_VILLAGE_LAYERS.plaza + 0.02);
    for (const seat of seating) {
      const chair = seat.kind === 'chair';
      villagePicture(this, chair ? 'seat' : 'bench', seat.x, seat.y)
        .setName(`sunbeam-composition:chess-plaza:seat:${seat.id}`)
        .setDepth(worldDepthForY(seat.y + (chair ? 34 : 36), 0.15))
        .setRotation(chair ? (seat.facing === 'east' ? -Math.PI / 2 : Math.PI / 2) : 0);
    }
    const tableObjects: Phaser.GameObjects.GameObject[] = [
      this.add.ellipse(0, 46, 168, 62, 0x625348, 0.2),
      this.add.rectangle(-44, 28, 14, 62, 0x79543d, 1),
      this.add.rectangle(44, 28, 14, 62, 0x79543d, 1),
      this.add
        .rectangle(0, -6, table.width, table.height, 0x9b6a4b, 1)
        .setStrokeStyle(4, 0x6f4b39, 0.96),
      this.add.rectangle(0, -11, 112, 80, 0xf0d8aa, 1).setStrokeStyle(3, 0x6d5140, 0.96),
    ];

    tableObjects.push(chessInlay(this));
    villageScenery(this, table.x, table.y, tableObjects, 144)
      .setName('sunbeam-composition:chess-plaza:table')
      .setDepth(worldDepthForY(table.y + 46, 0.25));

    villageScenery(
      this,
      sign.x,
      sign.y,
      [
        chessSign(this, sign.width),
        this.add
          .text(12, -6, 'SUNBEAM CHESS', {
            color: '#674b3f',
            fontFamily: 'Georgia, serif',
            fontSize: '15px',
            fontStyle: 'bold',
          })
          .setOrigin(0.5),
      ],
      136,
      100,
    )
      .setName('sunbeam-composition:chess-plaza:sign')
      .setDepth(worldDepthForY(sign.y + 54, 0.2));
  }

  private createVillageBoundaryFence(): void {
    const { segments, posts, lockedSouthGate } = SUNBEAM_VILLAGE_LAYOUT.boundaryFence;
    const objects: Phaser.GameObjects.GameObject[] = [];

    for (const segment of segments) {
      const horizontal = segment.orientation === 'horizontal';
      const count = Math.ceil(segment.length / 288);
      const pitch = segment.length / count;
      const rails = Array.from({ length: count }, (_, i) => {
        const offset = (i + 0.5) * pitch - segment.length / 2;
        return villagePicture(this, 'rail', horizontal ? offset : 0, horizontal ? 0 : offset)
          .setDisplaySize(pitch + 1, 72)
          .setAngle(horizontal ? 0 : segment.x > 1500 ? 90 : -90);
      });
      const along = segment.length / 2 + 2;
      villageScenery(
        this,
        segment.x,
        segment.y,
        rails,
        horizontal ? along : 38,
        horizontal ? 38 : along,
      )
        .setName(`sunbeam-composition:village-boundary:fence:${segment.id}`)
        .setDepth(SUNBEAM_VILLAGE_LAYERS.structureShadow);
    }
    for (const post of posts) {
      villagePicture(this, 'finial', post.x, post.y)
        .setName(`sunbeam-composition:village-boundary:post:${post.id}`)
        .setDepth(SUNBEAM_VILLAGE_LAYERS.structureShadow + 0.1);
    }

    objects.push(
      this.add
        .rectangle(
          lockedSouthGate.x,
          lockedSouthGate.y - 30,
          lockedSouthGate.width - 24,
          16,
          0x9b744f,
          1,
        )
        .setName('sunbeam-composition:village-boundary:locked-south-gate:rail:lower')
        .setStrokeStyle(3, 0x684e3b, 0.94),
      this.add
        .rectangle(
          lockedSouthGate.x,
          lockedSouthGate.y - 62,
          lockedSouthGate.width - 24,
          16,
          0xa9845b,
          1,
        )
        .setName('sunbeam-composition:village-boundary:locked-south-gate:rail:upper')
        .setStrokeStyle(3, 0x684e3b, 0.94),
    );

    this.add
      .existing(
        new SceneryGroup(this, [
          lockedSouthGate.x - 140,
          lockedSouthGate.y - 90,
          lockedSouthGate.x + 140,
          lockedSouthGate.y,
        ]).add(objects),
      )
      .setName('sunbeam-composition:village-boundary')
      .setDepth(SUNBEAM_VILLAGE_LAYERS.structureShadow);

    const candySignX = lockedSouthGate.x;
    const candySignY = lockedSouthGate.y - 92;
    const candySignObjects: Phaser.GameObjects.GameObject[] = [
      this.add
        .rectangle(candySignX, candySignY, 210, 68, 0xffefbf, 1)
        .setName('sunbeam-composition:village-boundary:locked-south-gate:sign')
        .setStrokeStyle(6, 0xe878a6, 0.98),
      this.add.rectangle(candySignX, candySignY - 27, 196, 8, 0x8ed0dd, 0.96),
      this.add.circle(candySignX - 88, candySignY - 5, 14, 0xf18aaf, 1),
      this.add.circle(candySignX + 88, candySignY - 5, 14, 0x86c9dc, 1),
      this.add.circle(candySignX - 72, candySignY + 21, 9, 0xf6ca67, 1),
      this.add.circle(candySignX + 72, candySignY + 21, 9, 0xc39ddd, 1),
      this.add
        .text(candySignX, candySignY - 2, `${AREAS.candylane.toUpperCase()}\nOPENING SOON`, {
          color: '#7b4767',
          fontFamily: 'Georgia, serif',
          fontSize: '14px',
          fontStyle: 'bold',
          align: 'center',
          lineSpacing: -1,
        })
        .setName('sunbeam-composition:village-boundary:locked-south-gate:sign:text')
        .setOrigin(0.5),
      candyPin(this, candySignX - 110, candySignY - 2, false).setName(
        'sunbeam-composition:village-boundary:locked-south-gate:lollipop:left',
      ),
      candyPin(this, candySignX + 110, candySignY - 2, true).setName(
        'sunbeam-composition:village-boundary:locked-south-gate:candy:right',
      ),
    ];

    this.add
      .existing(
        new SceneryGroup(this, [
          candySignX - 205,
          candySignY - 68,
          candySignX + 205,
          candySignY + 68,
        ]).add(candySignObjects),
      )
      .setName('sunbeam-composition:village-boundary:locked-south-gate:sign-layer')
      .setDepth(worldDepthForY(lockedSouthGate.y, 1.4));
  }

  private createVillageBunting(): void {
    const flags = SUNBEAM_VILLAGE_LAYOUT.highStreetBunting.map(({ from, to }, index) => {
      const start = resolveSunbeamShopRoofAnchor(from.building, from.anchor);
      const end = resolveSunbeamShopRoofAnchor(to.building, to.anchor);
      return villagePicture(
        this,
        `flags${index}`,
        start.x - 10,
        Math.min(start.y, end.y) - 10,
      ).setOrigin(0);
    });
    const crowns = SUNBEAM_VILLAGE_LAYOUT.landscaping.highStreet.trees;
    this.add
      .existing(new SceneryGroup(this, [925, 270, 2030, 470]).add(flags))
      .setName('sunbeam-composition:bunting')
      .setDepth(Math.max(...crowns.map((tree) => canopyDepth(tree.y))) + 0.01);
  }

  private createFountain(repaired: boolean): void {
    const { x, y } = SUNBEAM_VILLAGE_LAYOUT.fountain;
    villagePicture(this, repaired ? 'flow' : 'fountain', x, y)
      .setOrigin(0.5, 160 / 272)
      .setName('sunbeam-fountain:basin')
      .setDepth(SUNBEAM_VILLAGE_LAYERS.structureDetail);
  }

  private createWillowGarden(planted: boolean): void {
    const { x, y, width, height, beds, fenceSegments, fencePosts, sign } =
      SUNBEAM_VILLAGE_LAYOUT.willowGarden;
    const objects: Phaser.GameObjects.GameObject[] = [
      this.add
        .ellipse(0, 12, width + 34, height + 34, 0x98c98b, 0.34)
        .setName('sunbeam-composition:willow-garden:ground'),
      this.add
        .ellipse(0, 18, width - 24, height - 34, 0xb9d99f, 0.3)
        .setStrokeStyle(4, 0x7da06a, 0.38),
    ];

    for (const [row, bed] of beds.entries()) {
      objects.push(
        this.add
          .rectangle(bed.x, bed.y, bed.width, bed.height, planted ? 0x7e5e45 : 0x8d6d50, 0.98)
          .setName(`sunbeam-composition:willow-garden:bed:${bed.id}`)
          .setStrokeStyle(6, 0x6f8f58, 0.96),
        villagePicture(this, 'bed', bed.x, bed.y),
      );

      for (const [column, offsetX] of [-46, 0, 46].entries()) {
        if (planted) {
          const variety = varieties[(column + row) % varieties.length];
          const layers = moonflowerArt(
            this,
            x + bed.x + offsetX,
            40 + row * 3 + column,
            variety,
            column === 1 ? 72 : 62,
          );
          for (const layer of layers) layer.setPosition(bed.x + offsetX, bed.y + 27);
          objects.push(...layers);
        } else {
          objects.push(villagePicture(this, 'shoots', bed.x + offsetX, bed.y));
        }
      }
    }

    for (const segment of fenceSegments) {
      objects.push(
        this.add
          .rectangle(segment.x, segment.y, segment.width, segment.height, 0xb79262, 1)
          .setName(`sunbeam-composition:willow-garden:fence:${segment.id}`)
          .setStrokeStyle(3, 0x765943, 0.9),
      );
    }

    for (const post of fencePosts) {
      objects.push(
        this.add
          .rectangle(post.x, post.y, 30, 30, 0x8b694d, 1)
          .setName(`sunbeam-composition:willow-garden:post:${post.id}`)
          .setStrokeStyle(4, 0x684e3b, 0.96),
        villagePicture(this, 'finial', post.x, post.y - 2).setScale(0.86),
      );
    }

    objects.push(villagePicture(this, 'potting', 188, 60));
    // Keep the H3.5 physical plaque, now integrated on the front edge of the expanded garden.
    objects.push(
      this.add.rectangle(sign.x - 110, sign.y + 26, 10, 54, 0x775844, 1),
      this.add.rectangle(sign.x + 110, sign.y + 26, 10, 54, 0x775844, 1),
      this.add
        .rectangle(sign.x, sign.y, sign.width, sign.height, 0xf2dfad, 1)
        .setName('sunbeam-composition:willow-garden:sign')
        .setStrokeStyle(5, 0x775844, 0.95),
      villagePicture(this, 'garden-rim', sign.x, sign.y),
      this.add
        .text(sign.x, sign.y, planted ? "WILLOW'S MOONFLOWERS" : "WILLOW'S GARDEN", {
          color: '#5d4c4d',
          fontFamily: 'Georgia, serif',
          fontSize: '15px',
          fontStyle: 'bold',
        })
        .setName('sunbeam-composition:willow-garden:sign:text')
        .setOrigin(0.5),
      this.add.circle(sign.x - 126, sign.y, 8, 0xffe48b, 0.96),
      this.add.circle(sign.x + 126, sign.y, 8, 0xffe48b, 0.96),
    );

    villageScenery(this, x, y, objects, 380, 226)
      .setName('sunbeam-composition:willow-garden')
      .setDepth(SUNBEAM_VILLAGE_LAYERS.groundDetail);
  }

  private createUnicornPlayground(): void {
    const playground = SUNBEAM_VILLAGE_LAYOUT.playground;
    const ground = this.add.graphics().setName('sunbeam-playground:ground');

    ground.fillStyle(0xc9e3a2, 0.62);
    ground.lineStyle(5, 0x8ebc7c, 0.46);
    ground.beginPath();
    ground.moveTo(-playground.width / 2 + 24, -48);
    ground.lineTo(-playground.width / 2 + 70, -playground.height / 2 + 28);
    ground.lineTo(-65, -playground.height / 2 + 8);
    ground.lineTo(84, -playground.height / 2 + 20);
    ground.lineTo(playground.width / 2 - 18, -86);
    ground.lineTo(playground.width / 2 - 4, 34);
    ground.lineTo(playground.width / 2 - 48, playground.height / 2 - 22);
    ground.lineTo(44, playground.height / 2 - 4);
    ground.lineTo(-100, playground.height / 2 - 18);
    ground.lineTo(-playground.width / 2 + 18, 74);
    ground.closePath();
    ground.fillPath();
    ground.strokePath();

    const playObjects: Phaser.GameObjects.GameObject[] = [
      ground,
      villagePicture(this, 'seesaw', -58, 46).setName('sunbeam-playground:seesaw'),
      villagePicture(this, 'slide', 104, -36).setName('sunbeam-playground:slide'),
      villagePicture(this, 'climber', -131, -70).setName('sunbeam-playground:climbing-frame'),
    ];
    for (const shrub of playground.shrubs) {
      playObjects.push(
        villagePicture(this, 'hedge', shrub.x, shrub.y)
          .setDisplaySize(shrub.width + 12, shrub.height + 16)
          .setName(`sunbeam-playground:shrub:${shrub.id}`),
      );
    }

    villageScenery(this, playground.x, playground.y, playObjects, 320)
      .setName('sunbeam-composition:unicorn-playground')
      .setDepth(SUNBEAM_VILLAGE_LAYERS.groundDetail + 0.2);

    // Playground children are runtime residents owned by AmbientPopulationWorldManager.
    // The scene owns only the approved H3.7 equipment and landscaping.
  }

  private createEntrances(): void {
    const west = SUNBEAM_VILLAGE_LAYOUT.entrances.moonflowerGlade.position;
    const east = SUNBEAM_VILLAGE_LAYOUT.entrances.rainbowMeadow.position;

    const gate = SUNBEAM_VILLAGE_LAYOUT.gate;
    const createGate = (
      id: string,
      x: number,
      y: number,
      label: string,
      direction: 'west' | 'east',
    ): void => {
      const boardX = direction === 'west' ? gate.boardX : -gate.boardX;
      const boardY = gate.boardY;
      const boardWidth = 300;

      const gatePostX = direction === 'west' ? gate.postX : -gate.postX;
      const arrow = direction === 'west' ? '←' : '→';
      const accent = direction === 'west' ? 0xa999dc : 0xf3bd72;
      const objects: Phaser.GameObjects.GameObject[] = [
        this.add.ellipse(gatePostX, -96, 64, 30, 0x5b554e, 0.18),
        this.add.ellipse(gatePostX, 96, 64, 30, 0x5b554e, 0.18),
        this.add
          .rectangle(gatePostX, -gate.postY, 30, 92, 0x7b674f, 1)
          .setName(`sunbeam-composition:gateway:${id}:post:north`)
          .setStrokeStyle(4, 0x5f503f, 0.92),
        this.add
          .rectangle(gatePostX, gate.postY, 30, 92, 0x7b674f, 1)
          .setName(`sunbeam-composition:gateway:${id}:post:south`)
          .setStrokeStyle(4, 0x5f503f, 0.92),
        villagePicture(this, 'post', gatePostX, -gate.postY),
        villagePicture(this, 'post', gatePostX, gate.postY),
        this.add.circle(gatePostX, -150, 22, accent, 1).setStrokeStyle(4, 0xfff3cf, 0.9),
        this.add.circle(gatePostX, gate.postY - 52, 22, accent, 1).setStrokeStyle(4, 0xfff3cf, 0.9),
        villagePicture(this, 'glint', gatePostX, -150),
        villagePicture(this, 'glint', gatePostX, gate.postY - 52),
      ];
      villageScenery(this, x, y, objects, 196)
        .setName(`sunbeam-composition:gateway:${id}`)
        .setDepth(SUNBEAM_VILLAGE_LAYERS.gateway);

      // The supports finish above the road. Sort them separately from the
      // southern gatepost, which can legitimately cover a passing traveller.
      const sign = [
        this.add
          .rectangle(boardX, boardY, boardWidth, 58, 0x543252, 1)
          .setName(`sunbeam-composition:gateway:${id}:sign`)
          .setStrokeStyle(5, 0x755640, 0.96),
        villagePicture(this, 'waymark', boardX, boardY + 22),
        this.add
          .text(boardX, boardY - 1, `${arrow} ${label}`, {
            color: '#fff6cf',
            fontFamily: 'Georgia, serif',
            fontSize: '17px',
            fontStyle: 'bold',
          })
          .setName(`sunbeam-composition:gateway:${id}:sign:text`)
          .setOrigin(0.5),
      ];

      villageScenery(this, x, y, sign, 462, 199)
        .setName(`sunbeam-composition:gateway:${id}:waymark`)
        .setDepth(worldDepthForY(y + gate.footY + 7));
    };

    createGate('moonflower-glade', west.x + gate.inset, west.y, 'MOONFLOWER GLADE', 'west');
    createGate('rainbow-meadow', east.x - gate.inset, east.y, 'RAINBOW MEADOW', 'east');
  }

  private createVillageLandscaping(): void {
    const { highStreet, flowerBeds } = SUNBEAM_VILLAGE_LAYOUT.landscaping;

    for (const tree of highStreet.trees) {
      villagePicture(this, 'lime', tree.x, tree.y)
        .setOrigin(0.5, 0.61)
        .setScale(0.78)
        .setName(`sunbeam-landscaping:tree:${tree.id}`)
        .setDepth(canopyDepth(tree.y));
    }
    for (const shrub of highStreet.shrubs) {
      villagePicture(this, 'hedge', shrub.x, shrub.y)
        .setDisplaySize(shrub.width + 12, shrub.height + 20)
        .setName(`sunbeam-landscaping:shrub:${shrub.id}`)
        .setDepth(worldDepthForY(shrub.y + 18, -0.45));
    }
    for (const bed of flowerBeds) {
      villageScenery(this, bed.x, bed.y, [villageFlowers(this, bed)], 150)
        .setName(`sunbeam-landscaping:flower-bed:${bed.id}`)
        .setDepth(worldDepthForY(bed.y + bed.height / 2, -0.5));
    }
  }

  private createCollisionMap(): Phaser.Physics.Arcade.StaticGroup {
    const collisionGroup = this.physics.add.staticGroup();

    for (const collider of SUNBEAM_VILLAGE_MAP.colliders) {
      const blocker = collisionGroup.create(
        collider.x,
        collider.y,
        COLLISION_TEXTURE_KEY,
      ) as Phaser.Physics.Arcade.Image;
      blocker.setDisplaySize(collider.width, collider.height).setVisible(false).refreshBody();
    }

    return collisionGroup;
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
}
