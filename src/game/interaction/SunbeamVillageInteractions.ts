import { AREAS } from '../../content/everhorn';
import type Phaser from 'phaser';
import { getBrowserSaveService } from '../save/browserSaveService';
import {
  MOONFLOWER_GLADE_LOCATION_ID,
  saveLocationCheckpoint,
} from '../save/saveLocationCheckpoint';
import {
  startMarigoldConversation,
  startPebbleConversation,
  startWillowConversation,
} from '../story/WorldStoryConversations';
import { MOONFLOWER_GLADE_MAP, setMoonflowerGladePlayerSpawn } from '../world/MoonflowerGladeMap';
import {
  RAINBOW_MEADOW_LOCATION_ID,
  RAINBOW_MEADOW_MAP,
  setRainbowMeadowPlayerSpawn,
} from '../world/RainbowMeadowMap';
import { setSunbeamVillagePlayerSpawn, SUNBEAM_VILLAGE_MAP } from '../world/SunbeamVillageMap';
import { SUNBEAM_VILLAGE_LAYOUT } from '../world/SunbeamVillageLayout';
import type { VillageInteriorId } from '../world/VillageInteriorMap';
import type { InteractionTarget } from './InteractionTarget';
import { createWalkThroughDoorTarget } from './createWalkThroughDoorTarget';
import { getSceneInteractionRegistry } from './SceneInteractionRegistry';

export const SUNBEAM_VILLAGE_INTERACTION_OWNER = 'sunbeam-village';

function landmarkApproach(id: string): { x: number; y: number } {
  const landmark = SUNBEAM_VILLAGE_MAP.landmarks.find((candidate) => candidate.id === id);
  if (!landmark) {
    throw new Error(`Sunbeam Village interaction references missing landmark: ${id}`);
  }
  return landmark.approach;
}

function entrancePosition(id: string): { x: number; y: number } {
  const entrance = SUNBEAM_VILLAGE_MAP.entrances.find((candidate) => candidate.id === id);
  if (!entrance) {
    throw new Error(`Sunbeam Village interaction references missing entrance: ${id}`);
  }
  return entrance.position;
}

function npcPosition(id: string): { x: number; y: number } {
  const marker = SUNBEAM_VILLAGE_MAP.npcMarkers.find((candidate) => candidate.id === id);
  if (!marker) {
    throw new Error(`Sunbeam Village interaction references missing NPC marker: ${id}`);
  }
  return marker.position;
}

/** Art doorstep is just in front of the building. The player centre must clear
 * the solid building collider, so cross 20px south of that visual anchor. */
export function villageDoorThreshold(doorstep: { x: number; y: number }): { x: number; y: number } {
  return { x: doorstep.x, y: doorstep.y + 20 };
}

function residenceDoor(
  scene: Phaser.Scene,
  id: Extract<VillageInteriorId, `${string}-cottage`>,
  label: string,
): InteractionTarget {
  const residence = SUNBEAM_VILLAGE_LAYOUT.residences.find((candidate) => candidate.id === id);
  if (!residence) {
    throw new Error(`Sunbeam Village interaction references missing residence: ${id}`);
  }
  const { doorstep, approach } = residence;
  return createWalkThroughDoorTarget({
    id: `interaction:village-residence-${id.replace('-cottage', '')}`,
    label,
    actionLabel: 'Enter',
    actionKind: 'enter',
    result: { type: 'callback', activate: () => enterInterior(scene, id, approach) },
    position: villageDoorThreshold(doorstep),
    directArea: {
      width: 148,
      height: 196,
      offsetY: -46,
    },
  });
}

function shopDoor(
  scene: Phaser.Scene,
  id: 'bakery' | 'accessory-shop' | 'library',
  label: string,
  building: { doorstep: { x: number; y: number }; approach: { x: number; y: number } },
): InteractionTarget {
  return createWalkThroughDoorTarget({
    id: `interaction:village-${id}`,
    label,
    actionLabel: 'Enter',
    position: villageDoorThreshold(building.doorstep),
    directArea: { width: 165, height: 200, offsetY: -55 },
    result: { type: 'callback', activate: () => enterInterior(scene, id, building.approach) },
  });
}

function enterInterior(
  scene: Phaser.Scene,
  interiorId: VillageInteriorId,
  returnPosition: { x: number; y: number },
): void {
  setSunbeamVillagePlayerSpawn(returnPosition);
  scene.scene.start('VillageInteriorScene', {
    interiorId,
    returnScene: 'SunbeamVillageScene',
  });
}

function leaveVillage(
  scene: Phaser.Scene,
  destination: 'moonflower-glade' | 'rainbow-meadow',
): void {
  if (destination === 'moonflower-glade') {
    const villageEntrance = MOONFLOWER_GLADE_MAP.entrances.find(
      (entrance) => entrance.id === 'sunbeam-village',
    );
    if (villageEntrance) {
      setMoonflowerGladePlayerSpawn(villageEntrance.approach);
    }
    saveLocationCheckpoint(getBrowserSaveService(), MOONFLOWER_GLADE_LOCATION_ID);
    scene.scene.start('MoonflowerGladeScene');
    return;
  }

  const villageEntrance = RAINBOW_MEADOW_MAP.entrances.find(
    (entrance) => entrance.id === 'sunbeam-village',
  );
  if (villageEntrance) {
    setRainbowMeadowPlayerSpawn(villageEntrance.approach);
  }
  saveLocationCheckpoint(getBrowserSaveService(), RAINBOW_MEADOW_LOCATION_ID);
  scene.scene.start('RainbowMeadowScene');
}

export function createSunbeamVillageInteractions(scene: Phaser.Scene): InteractionTarget[] {
  return [
    shopDoor(scene, 'bakery', 'Sunbeam Bakery', SUNBEAM_VILLAGE_LAYOUT.buildings.bakery),
    shopDoor(
      scene,
      'accessory-shop',
      'Twinkle & Thread',
      SUNBEAM_VILLAGE_LAYOUT.buildings.accessoryShop,
    ),
    shopDoor(scene, 'library', 'Story House', SUNBEAM_VILLAGE_LAYOUT.buildings.library),
    {
      id: 'interaction:village-fountain',
      label: 'Sunbeam Fountain',
      actionLabel: 'Make a wish',
      actionKind: 'inspect',
      position: landmarkApproach('sunbeam-fountain'),
      interactionRadius: 145,
      result: {
        type: 'message',
        title: 'Sunbeam Fountain',
        message: 'The water catches a tiny rainbow when you get close. Maybe wishes linger here.',
      },
    },
    {
      id: 'interaction:village-willow',
      label: 'Willow',
      actionLabel: 'Talk',
      actionKind: 'talk',
      position: npcPosition('willow'),
      interactionRadius: 150,
      priority: 30,
      result: { type: 'callback', activate: () => startWillowConversation(scene) },
    },
    {
      id: 'interaction:village-marigold',
      label: 'Marigold',
      actionLabel: 'Talk',
      actionKind: 'talk',
      position: npcPosition('marigold'),
      interactionRadius: 150,
      priority: 30,
      // Match the Talk target to the physical scene-session presence. If the picnic
      // becomes ready during this conversation, Marigold remains available until Sunbeam closes.
      visible: () => scene.children.getByName('core-npc:marigold:world') !== null,
      result: { type: 'callback', activate: () => startMarigoldConversation(scene) },
    },
    {
      id: 'interaction:village-pebble',
      label: 'Pebble',
      actionLabel: 'Talk',
      actionKind: 'talk',
      position: npcPosition('pebble'),
      interactionRadius: 150,
      priority: 30,
      result: { type: 'callback', activate: () => startPebbleConversation(scene) },
    },
    residenceDoor(scene, 'rosehip-cottage', 'Rosehip Cottage'),
    residenceDoor(scene, 'bluebell-cottage', 'Bluebell Cottage'),
    residenceDoor(scene, 'sunpetal-cottage', 'Sunpetal Cottage'),
    {
      id: 'interaction:village-south-gate',
      label: `${AREAS.candylane} Gate`,
      actionLabel: 'Inspect',
      actionKind: 'inspect',
      position: SUNBEAM_VILLAGE_LAYOUT.boundaryFence.lockedSouthGate.approach,
      interactionRadius: 150,
      result: {
        type: 'message',
        title: AREAS.candylane,
        message: `${AREAS.candylane} is opening soon! The unicorn theme park is still getting its rides, treats and sparkles ready for visitors.`,
      },
    },
    {
      id: 'interaction:village-glade-gate',
      label: 'Moonflower Glade',
      actionLabel: 'Go home',
      actionKind: 'enter',
      activationMode: 'automatic',
      doorDirection: 'left',
      position: entrancePosition('moonflower-glade'),
      interactionRadius: 130,
      priority: 20,
      result: {
        type: 'callback',
        activate: () => leaveVillage(scene, 'moonflower-glade'),
      },
    },
    {
      id: 'interaction:village-meadow-gate',
      label: 'Rainbow Meadow',
      actionLabel: 'Visit meadow',
      actionKind: 'enter',
      activationMode: 'automatic',
      doorDirection: 'right',
      position: entrancePosition('rainbow-meadow'),
      interactionRadius: 130,
      priority: 20,
      result: {
        type: 'callback',
        activate: () => leaveVillage(scene, 'rainbow-meadow'),
      },
    },
  ];
}

export function registerSunbeamVillageInteractions(scene: Phaser.Scene): void {
  getSceneInteractionRegistry(scene).replaceOwnerTargets(
    SUNBEAM_VILLAGE_INTERACTION_OWNER,
    createSunbeamVillageInteractions(scene),
  );
}
