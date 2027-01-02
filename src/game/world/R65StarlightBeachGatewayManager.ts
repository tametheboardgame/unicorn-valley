import { matchesDoorDirection } from '../interaction/DoorMovementIntent';
import { WalkThroughCrossingTracker } from '../interaction/WalkThroughCrossingTracker';
import {
  isWorldDoorTransitionActive,
  runWorldDoorTransition,
} from '../interaction/WorldDoorTransition';
import { isInteractionActivationSuppressed } from '../interaction/InteractionModalState';
import Phaser from 'phaser';
import { RefreshThrottle } from '../performance/RefreshThrottle';
import type { PlayerFacing } from '../player/PlayerMovement';
import { getBrowserSaveService } from '../save/browserSaveService';
import { saveLocationCheckpoint } from '../save/saveLocationCheckpoint';
import { ensureStarlightBeachScene } from '../scenes/StarlightBeachSceneRegistration';
import { shouldActivateWalkThroughGateway } from './RegionGatewayRules';
import {
  setStarlightBeachPlayerSpawn,
  STARLIGHT_BEACH_ENTRANCE,
  STARLIGHT_BEACH_LOCATION_ID,
} from './StarlightBeachLocation';
import { setWorldArrivalFacing } from './WorldArrivalState';
import {
  setWhisperingWoodsPlayerSpawn,
  WHISPERING_WOODS_LOCATION_ID,
  WOODS_BEACH_PASSAGE,
} from './WhisperingWoodsMap';
import { worldDepthForY } from './WorldDepth';
import { WORLD_PLAYER_NAME } from './WorldTraversalPolishManager';

interface BeachGatewayDefinition {
  id: string;
  sceneKey: string;
  label: string;
  position: { x: number; y: number };
  destinationSceneKey: string;
  destinationLocationId: string;
  destinationSpawn: { x: number; y: number };
  destinationFacing: PlayerFacing;
  accent: number;
}

interface BeachGatewayState {
  scene: Phaser.Scene;
  definition: BeachGatewayDefinition;
  container: Phaser.GameObjects.Container;
  prompt: Phaser.GameObjects.Text;
  crossing: WalkThroughCrossingTracker;
}

const BEACH_GATEWAYS: readonly BeachGatewayDefinition[] = [
  {
    id: 'gateway:whispering-woods-starlight-beach',
    sceneKey: 'WhisperingWoodsScene',
    label: 'Starlight Beach',
    position: WOODS_BEACH_PASSAGE.threshold,
    destinationSceneKey: 'StarlightBeachScene',
    destinationLocationId: STARLIGHT_BEACH_LOCATION_ID,
    destinationSpawn: STARLIGHT_BEACH_ENTRANCE.approach,
    destinationFacing: 'right',
    accent: 0xf2c97d,
  },
  {
    id: 'gateway:starlight-beach-whispering-woods',
    sceneKey: 'StarlightBeachScene',
    label: 'Whispering Woods',
    position: STARLIGHT_BEACH_ENTRANCE.position,
    destinationSceneKey: 'WhisperingWoodsScene',
    destinationLocationId: WHISPERING_WOODS_LOCATION_ID,
    destinationSpawn: WOODS_BEACH_PASSAGE.returnPoint,
    destinationFacing: 'left',
    accent: 0x75a97a,
  },
];

function findPlayer(scene: Phaser.Scene): Phaser.GameObjects.Sprite | null {
  const player = scene.children.getByName(WORLD_PLAYER_NAME);
  return player instanceof Phaser.GameObjects.Sprite ? player : null;
}

export class R65StarlightBeachGatewayManager {
  private readonly throttle = new RefreshThrottle(90);
  private readonly states = new Map<string, BeachGatewayState>();

  public constructor(private readonly game: Phaser.Game) {
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
    this.game.events.once(Phaser.Core.Events.DESTROY, () => {
      this.game.events.off(Phaser.Core.Events.POST_STEP, this.update, this);
      for (const id of [...this.states.keys()]) {
        this.clearState(id);
      }
    });
  }

  private update(): void {
    if (!this.throttle.shouldRun(this.game.loop.time)) {
      return;
    }

    for (const definition of BEACH_GATEWAYS) {
      const scene = this.game.scene.keys[definition.sceneKey];
      if (!scene?.scene.isActive()) {
        this.clearState(definition.id);
        continue;
      }

      const state = this.ensureState(scene, definition);
      const player = findPlayer(scene);
      if (!player) {
        continue;
      }

      const distance = Phaser.Math.Distance.Between(
        player.x,
        player.y,
        definition.position.x,
        definition.position.y,
      );
      state.prompt.setVisible(distance <= 245);
      const inside = shouldActivateWalkThroughGateway(distance, false);
      const crossed = state.crossing.observe(
        [
          {
            id: definition.id,
            inside,
            directed: matchesDoorDirection(
              definition.destinationFacing,
              player.getData('world-movement-intent'),
            ),
          },
        ],
        !isInteractionActivationSuppressed() && !isWorldDoorTransitionActive(scene),
      );
      if (crossed.size) {
        runWorldDoorTransition(scene, definition.label, () => this.activateGateway(state));
        return;
      }
    }
  }

  private ensureState(scene: Phaser.Scene, definition: BeachGatewayDefinition): BeachGatewayState {
    const existing = this.states.get(definition.id);
    if (existing?.scene === scene && existing.container.active) {
      return existing;
    }

    this.clearState(definition.id);
    // This is a physical open trail, not a portal. The walkway runs to the edge;
    // paired driftwood lanterns and a mounted directional sign identify the route.
    const leftwards = definition.destinationFacing === 'left';
    const side = leftwards ? 1 : -1;
    const art = scene.add.graphics();
    for (const y of [-102, 102]) {
      art.fillStyle(0x40392e, 0.2).fillEllipse(5, y + 8, 58, 22);
      art.fillStyle(0x624d3d).fillRoundedRect(-12, y - 65, 24, 72, 7);
      art.fillStyle(0xb49062).fillRoundedRect(-8, y - 61, 16, 64, 5);
      art.lineStyle(2, 0x866446).lineBetween(-4, y - 45, -4, y - 8);
      art.fillStyle(0xd6bd8c).fillRoundedRect(-17, y - 58, 34, 9, 3);
      art.fillStyle(0x4a6560).fillRoundedRect(-16, y - 95, 32, 39, 6);
      art.fillStyle(0xffd991).fillRoundedRect(-11, y - 89, 22, 26, 4);
      art.fillStyle(0xfff0be).fillRoundedRect(-6, y - 86, 9, 18, 3);
      art.fillStyle(0x49635f).fillTriangle(-21, y - 93, 0, y - 110, 21, y - 93);
      art.fillStyle(definition.accent).fillCircle(0, y - 105, 4);
    }

    const signX = side * 112;
    const signY = -142;
    const label = scene.add
      .text(signX, signY - 9, definition.label, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#fff2cf',
      })
      .setName(`${definition.id}:sign`)
      .setOrigin(0.5);
    const prompt = scene.add
      .text(signX, signY + 12, leftwards ? '← Walk through' : 'Walk through →', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffe6a9',
      })
      .setName(`${definition.id}:prompt`)
      .setOrigin(0.5)
      .setVisible(false);

    const width = Math.max(206, label.width + 35);
    const height = 53;
    const left = signX - width / 2;
    const top = signY - height / 2;
    for (const x of [left + 21, left + width - 21]) {
      art.fillStyle(0x5e493b).fillRoundedRect(x - 6, signY, 12, 65, 3);
      art.fillStyle(0xc5a379).fillRect(x - 3, signY, 4, 65);
    }
    art.fillStyle(0x453d3a, 0.3).fillRoundedRect(left + 3, top + 4, width, height, 7);
    art.fillStyle(0xe5c79a).fillRoundedRect(left, top, width, height, 7);
    art.fillStyle(0x416a62).fillRoundedRect(left + 4, top + 4, width - 8, height - 8, 5);
    art
      .lineStyle(1, 0xffe4b3, 0.8)
      .strokeRoundedRect(left + 7, top + 7, width - 14, height - 14, 3);
    art.fillStyle(definition.accent).fillCircle(left + 12, signY, 3);
    art.fillCircle(left + width - 12, signY, 3);

    const container = scene.add
      .container(definition.position.x, definition.position.y, [art, label, prompt])
      .setName(definition.id)
      .setDepth(worldDepthForY(definition.position.y + 104, 0.5));

    const state: BeachGatewayState = {
      scene,
      definition,
      container,
      prompt,
      crossing: new WalkThroughCrossingTracker(),
    };
    this.states.set(definition.id, state);
    return state;
  }

  private async activateGateway(state: BeachGatewayState): Promise<void> {
    if (!state.scene.scene.isActive()) {
      return;
    }

    if (state.definition.destinationSceneKey === 'StarlightBeachScene') {
      await ensureStarlightBeachScene(this.game);
      setStarlightBeachPlayerSpawn(state.definition.destinationSpawn);
    } else if (state.definition.destinationSceneKey === 'WhisperingWoodsScene') {
      setWhisperingWoodsPlayerSpawn(state.definition.destinationSpawn);
    }

    if (!state.scene.scene.isActive()) {
      return;
    }

    setWorldArrivalFacing(state.definition.destinationSceneKey, state.definition.destinationFacing);
    saveLocationCheckpoint(getBrowserSaveService(), state.definition.destinationLocationId);
    state.scene.scene.start(state.definition.destinationSceneKey);
  }

  private clearState(id: string): void {
    const state = this.states.get(id);
    if (!state) {
      return;
    }
    state.container.destroy(true);
    this.states.delete(id);
  }
}

let manager: R65StarlightBeachGatewayManager | null = null;

export function getR65StarlightBeachGatewayManager(
  game: Phaser.Game,
): R65StarlightBeachGatewayManager {
  manager ??= new R65StarlightBeachGatewayManager(game);
  return manager;
}
