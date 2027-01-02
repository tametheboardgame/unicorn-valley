import { matchesDoorDirection } from '../interaction/DoorMovementIntent';
import { WalkThroughCrossingTracker } from '../interaction/WalkThroughCrossingTracker';
import {
  isWorldDoorTransitionActive,
  runWorldDoorTransition,
} from '../interaction/WorldDoorTransition';
import { isInteractionActivationSuppressed } from '../interaction/InteractionModalState';
import Phaser from 'phaser';
import { CRYSTAL_CASCADE_RACE_ID } from '../../content/r5RaceIds';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import type { PlayerFacing } from '../player/PlayerMovement';
import { launchRainbowRunRace } from '../racing/RaceMiniGameAdapter';
import { getCrystalCascadeUnlockState } from '../racing/RaceProgression';
import { getBrowserSaveService } from '../save/browserSaveService';
import { saveLocationCheckpoint } from '../save/saveLocationCheckpoint';
import { ensureSceneRegistered } from '../scenes/SceneManifest';
import {
  CRYSTAL_BROOK_LOCATION_ID,
  CRYSTAL_BROOK_MAP,
  CRYSTAL_BROOK_CRYSTAL_CUP_THRESHOLD,
  CRYSTAL_BROOK_WOODS_THRESHOLD,
  setCrystalBrookPlayerSpawn,
} from './CrystalBrookMap';
import {
  CRYSTAL_CUP_HUB_LAYOUT,
  CRYSTAL_CUP_HUB_LOCATION_ID,
  setCrystalCupHubPlayerSpawn,
} from './CrystalCupHubMap';
import {
  RAINBOW_MEADOW_LOCATION_ID,
  RAINBOW_MEADOW_MAP,
  setRainbowMeadowPlayerSpawn,
} from './RainbowMeadowMap';
import { INTERACTIVE_GATEWAY_RADIUS, shouldActivateWalkThroughGateway } from './RegionGatewayRules';
import {
  setWhisperingWoodsPlayerSpawn,
  WHISPERING_WOODS_LOCATION_ID,
  WHISPERING_WOODS_MAP,
} from './WhisperingWoodsMap';
import { setWorldArrivalFacing } from './WorldArrivalState';
import { WORLD_PLAYER_NAME } from './WorldTraversalPolishManager';

interface RegionGatewayDefinition {
  id: string;
  sceneKey: string;
  label: string;
  position: { x: number; y: number };
  destinationSceneKey: string;
  destinationLocationId: string;
  destinationSpawn: { x: number; y: number };
  destinationFacing: PlayerFacing;
  accent: number;
  icon: string;
  raceCourseId?: string;
  presentation?: 'standard' | 'functional-only';
}

interface GatewayState {
  scene: Phaser.Scene;
  definition: RegionGatewayDefinition;
  container: Phaser.GameObjects.Container;
  lockClue: Phaser.GameObjects.Text | null;
  crossing: WalkThroughCrossingTracker;
}

function requireEntrance<T extends { id: string }>(
  entrances: readonly T[],
  id: string,
  owner: string,
): T {
  const entrance = entrances.find((candidate) => candidate.id === id);
  if (!entrance) {
    throw new Error(`${owner} is missing required entrance: ${id}`);
  }
  return entrance;
}

const MEADOW_CRYSTAL_BROOK_ENTRANCE = requireEntrance(
  RAINBOW_MEADOW_MAP.entrances,
  'crystal-brook',
  'Rainbow Meadow',
);
const BROOK_ENTRANCE = requireEntrance(
  CRYSTAL_BROOK_MAP.entrances,
  'rainbow-meadow',
  'Crystal Brook',
);
const BROOK_WOODS_GATE_POSITION = CRYSTAL_BROOK_WOODS_THRESHOLD.position;
const BROOK_WOODS_RETURN_POSITION = CRYSTAL_BROOK_WOODS_THRESHOLD.approach;
const CRYSTAL_CASCADE_GATE_POSITION = CRYSTAL_BROOK_CRYSTAL_CUP_THRESHOLD.position;
const WOODS_ENTRANCE = WHISPERING_WOODS_MAP.entrances[0];

const R5_REGION_GATEWAYS: readonly RegionGatewayDefinition[] = [
  {
    id: 'gateway:meadow-crystal-brook',
    sceneKey: 'RainbowMeadowScene',
    label: 'Crystal Brook',
    position: MEADOW_CRYSTAL_BROOK_ENTRANCE.position,
    destinationSceneKey: 'CrystalBrookScene',
    destinationLocationId: CRYSTAL_BROOK_LOCATION_ID,
    destinationSpawn: BROOK_ENTRANCE.approach,
    destinationFacing: 'right',
    accent: 0x74cbd3,
    icon: '💎',
    presentation: 'functional-only',
  },
  {
    id: 'gateway:crystal-brook-meadow',
    sceneKey: 'CrystalBrookScene',
    label: 'Rainbow Meadow',
    position: BROOK_ENTRANCE.position,
    destinationSceneKey: 'RainbowMeadowScene',
    destinationLocationId: RAINBOW_MEADOW_LOCATION_ID,
    destinationSpawn: MEADOW_CRYSTAL_BROOK_ENTRANCE.approach,
    destinationFacing: 'left',
    accent: 0xe5b6df,
    icon: '🌈',
    presentation: 'functional-only',
  },
  {
    id: 'gateway:crystal-brook-whispering-woods',
    sceneKey: 'CrystalBrookScene',
    label: 'Whispering Woods',
    position: BROOK_WOODS_GATE_POSITION,
    destinationSceneKey: 'WhisperingWoodsScene',
    destinationLocationId: WHISPERING_WOODS_LOCATION_ID,
    destinationSpawn: WOODS_ENTRANCE.approach,
    destinationFacing: 'right',
    accent: 0x7aaa78,
    icon: '🌲',
    presentation: 'functional-only',
  },
  {
    id: 'gateway:whispering-woods-crystal-brook',
    presentation: 'functional-only',
    sceneKey: 'WhisperingWoodsScene',
    label: 'Crystal Brook',
    position: WOODS_ENTRANCE.position,
    destinationSceneKey: 'CrystalBrookScene',
    destinationLocationId: CRYSTAL_BROOK_LOCATION_ID,
    destinationSpawn: BROOK_WOODS_RETURN_POSITION,
    destinationFacing: 'left',
    accent: 0x74cbd3,
    icon: '💎',
  },
  {
    id: 'gateway:crystal-brook-crystal-cascade',
    sceneKey: 'CrystalBrookScene',
    label: 'The Crystal Cup Raceway',
    position: CRYSTAL_CASCADE_GATE_POSITION,
    destinationSceneKey: 'CrystalCupEntryScene',
    destinationLocationId: CRYSTAL_CUP_HUB_LOCATION_ID,
    destinationSpawn: CRYSTAL_CUP_HUB_LAYOUT.playerSpawn,
    destinationFacing: 'up',
    accent: 0x70d2da,
    icon: '🏁',
    presentation: 'functional-only',
  },
];

function findPlayer(scene: Phaser.Scene): Phaser.GameObjects.Sprite | null {
  const player = scene.children.getByName(WORLD_PLAYER_NAME);
  return player instanceof Phaser.GameObjects.Sprite ? player : null;
}

export class R5RegionGatewayManager {
  private readonly states = new Map<string, GatewayState>();

  public constructor(private readonly game: Phaser.Game) {
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
  }

  private update(): void {
    for (const definition of R5_REGION_GATEWAYS) {
      const scene = this.game.scene.getScene(definition.sceneKey);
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

      if (!definition.raceCourseId) {
        const insideWalkThrough = shouldActivateWalkThroughGateway(distance, false);
        const crossed = state.crossing.observe(
          [
            {
              id: definition.id,
              inside: insideWalkThrough,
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
        continue;
      }

      const unlock = this.getRaceUnlockState(definition);
      state.lockClue?.setText(`🔒 ${unlock.clue}`).setVisible(!unlock.unlocked && distance <= 285);
    }
  }

  private getRaceUnlockState(definition: RegionGatewayDefinition): {
    unlocked: boolean;
    clue: string;
  } {
    if (definition.raceCourseId !== CRYSTAL_CASCADE_RACE_ID) {
      return { unlocked: true, clue: '' };
    }
    const saveService = getBrowserSaveService();
    const save = saveService.load() ?? saveService.createNewGame();
    return getCrystalCascadeUnlockState(save);
  }

  private ensureState(scene: Phaser.Scene, definition: RegionGatewayDefinition): GatewayState {
    const existing = this.states.get(definition.id);
    if (existing?.scene === scene && existing.container.active) {
      return existing;
    }

    this.clearState(definition.id);

    if (definition.presentation === 'functional-only') {
      const container = scene.add
        .container(definition.position.x, definition.position.y)
        .setName(`r5-region-gateway:functional:${definition.id}`)
        .setVisible(false);
      const state: GatewayState = {
        scene,
        definition,
        container,
        lockClue: null,
        crossing: new WalkThroughCrossingTracker(),
      };
      this.states.set(definition.id, state);
      return state;
    }

    const glow = scene.add.circle(0, 0, 82, definition.accent, 0.15);
    const arch = scene.add
      .rectangle(0, 0, 110, 190, 0xfff5dc, 0.9)
      .setStrokeStyle(7, definition.accent, 0.9);
    const opening = scene.add.rectangle(0, 14, 72, 136, 0x5b7481, 0.82);
    const icon = scene.add
      .text(0, -58, definition.icon, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '34px',
      })
      .setOrigin(0.5);
    const sign = scene.add
      .text(0, 118, definition.label, {
        color: '#594e63',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        backgroundColor: '#fff9e8e8',
        padding: { x: 10, y: 5 },
      })
      .setOrigin(0.5);
    const lockClue = definition.raceCourseId
      ? scene.add
          .text(0, 166, '', {
            color: '#3c5660',
            fontFamily: 'system-ui, sans-serif',
            fontSize: '15px',
            fontStyle: 'bold',
            align: 'center',
            backgroundColor: '#effffff2',
            padding: { x: 10, y: 6 },
            wordWrap: { width: 360 },
          })
          .setOrigin(0.5)
          .setVisible(false)
      : null;
    const children: Phaser.GameObjects.GameObject[] = [glow, arch, opening, icon, sign];
    if (lockClue) {
      children.push(lockClue);
    }
    const container = scene.add
      .container(definition.position.x, definition.position.y, children)
      .setDepth(17);

    const state: GatewayState = {
      scene,
      definition,
      container,
      lockClue,
      crossing: new WalkThroughCrossingTracker(),
    };

    scene.tweens.add({
      targets: glow,
      alpha: { from: 0.12, to: 0.32 },
      scale: { from: 0.94, to: 1.12 },
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });

    this.states.set(definition.id, state);
    if (definition.raceCourseId) {
      getSceneInteractionRegistry(scene).replaceOwnerTargets(`r5-gateway:${definition.id}`, [
        {
          id: `interaction:${definition.id}`,
          label: definition.label,
          actionLabel: 'Start race',
          actionKind: 'start',
          position: definition.position,
          interactionRadius: INTERACTIVE_GATEWAY_RADIUS,
          priority: 25,
          directArea: {
            width: 360,
            height: 360,
            offsetY: 55,
            name: 'r6-wp6.18ij:crystal-cascade-tap-target',
          },
          visible: () => state.container.active,
          enabled: () => this.getRaceUnlockState(definition).unlocked,
          result: { type: 'callback', activate: () => this.activateGateway(state) },
        },
      ]);
    }
    return state;
  }

  private async activateGateway(state: GatewayState): Promise<void> {
    if (!state.scene.scene.isActive()) {
      return;
    }

    if (state.definition.raceCourseId) {
      const unlock = this.getRaceUnlockState(state.definition);
      if (!unlock.unlocked) {
        this.showLockedRaceClue(state.scene, unlock.clue);
        return;
      }
      setCrystalBrookPlayerSpawn(state.definition.destinationSpawn);
      setWorldArrivalFacing('CrystalBrookScene', state.definition.destinationFacing);
      saveLocationCheckpoint(getBrowserSaveService(), CRYSTAL_BROOK_LOCATION_ID);
      void launchRainbowRunRace(state.scene, {
        courseId: state.definition.raceCourseId,
        returnScene: 'CrystalBrookScene',
        worldContext: {
          locationId: 'crystal-brook',
          interactionId: `interaction:${state.definition.id}`,
        },
      });
      return;
    }

    if (state.definition.destinationSceneKey === 'CrystalBrookScene') {
      setCrystalBrookPlayerSpawn(state.definition.destinationSpawn);
    } else if (state.definition.destinationSceneKey === 'RainbowMeadowScene') {
      setRainbowMeadowPlayerSpawn(state.definition.destinationSpawn);
    } else if (state.definition.destinationSceneKey === 'WhisperingWoodsScene') {
      setWhisperingWoodsPlayerSpawn(state.definition.destinationSpawn);
    } else if (state.definition.destinationSceneKey === 'CrystalCupEntryScene') {
      setCrystalCupHubPlayerSpawn(state.definition.destinationSpawn);
    }

    if (state.definition.destinationSceneKey === 'CrystalCupEntryScene') {
      await ensureSceneRegistered(this.game, 'CrystalCupEntryScene');
      if (!state.scene.scene.isActive()) return;
    }
    setWorldArrivalFacing(state.definition.destinationSceneKey, state.definition.destinationFacing);
    saveLocationCheckpoint(getBrowserSaveService(), state.definition.destinationLocationId);
    state.scene.scene.start(state.definition.destinationSceneKey);
  }

  private showLockedRaceClue(scene: Phaser.Scene, clue: string): void {
    const existing = scene.children.getByName('crystal-cascade-lock-clue');
    existing?.destroy();
    const note = scene.add
      .text(CRYSTAL_CASCADE_GATE_POSITION.x, CRYSTAL_CASCADE_GATE_POSITION.y - 190, `🔒 ${clue}`, {
        color: '#3c5660',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        align: 'center',
        backgroundColor: '#effffff2',
        padding: { x: 12, y: 8 },
        wordWrap: { width: 370 },
      })
      .setName('crystal-cascade-lock-clue')
      .setOrigin(0.5)
      .setDepth(80);
    scene.time.delayedCall(2600, () => note.destroy());
  }

  private clearState(id: string): void {
    const state = this.states.get(id);
    if (!state) {
      return;
    }
    if (state.definition.raceCourseId) {
      getSceneInteractionRegistry(state.scene).clearOwner(`r5-gateway:${state.definition.id}`);
    }
    if (state.container.active) {
      state.container.destroy(true);
    }
    this.states.delete(id);
  }
}

let manager: R5RegionGatewayManager | null = null;

export function getR5RegionGatewayManager(game: Phaser.Game): R5RegionGatewayManager {
  manager ??= new R5RegionGatewayManager(game);
  return manager;
}
