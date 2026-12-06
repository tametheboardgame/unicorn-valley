import type { DiscoveryDefinition, ItemDefinition } from './contentTypes';

export const PETAL_PARADE_RACE_ID = 'race-course:rainbow-meadow-petal-parade' as const;
export const MOONCAP_TRAIL_RACE_ID = 'race-course:whispering-woods-mooncap-trail' as const;
export const MOSSY_HOLLOW_DASH_RACE_ID = 'race-course:whispering-woods-mossy-hollow-dash' as const;
export const GLOWFERN_SPRINT_RACE_ID = 'race-course:whispering-woods-glowfern-sprint' as const;
export const SHORELINE_SURGE_RACE_ID = 'race-course:starlight-beach-shoreline-surge' as const;

export const RIDER_TRAIL_EVENTS = {
  meadow: { id: 'rider-trial:meadow', title: 'Meadow Ribbon Trail' },
  crystal: { id: 'rider-trial:crystal', title: 'Crystal Lantern Trail' },
  woods: { id: 'rider-trial:woods', title: 'Firefly Lantern Trail' },
} as const;

export const PETAL_PARADE_FINISHER_RIBBON_ITEM_ID = 'item:petal-parade-finisher-ribbon' as const;
export const PETAL_PARADE_PODIUM_ROSETTE_ITEM_ID = 'item:petal-parade-podium-rosette' as const;
export const MOONCAP_TRAIL_FINISHER_RIBBON_ITEM_ID = 'item:mooncap-trail-finisher-ribbon' as const;
export const MOONCAP_TRAIL_PODIUM_ROSETTE_ITEM_ID = 'item:mooncap-trail-podium-rosette' as const;
export const GROTTO_GLOW_SPRINT_FINISHER_ITEM_ID =
  'item:grotto-glow-sprint-finisher-ribbon' as const;
export const GROTTO_GLOW_SPRINT_PODIUM_ITEM_ID = 'item:grotto-glow-sprint-podium-rosette' as const;
export const SHORELINE_SURGE_FINISHER_RIBBON_ITEM_ID =
  'item:shoreline-surge-finisher-ribbon' as const;
export const SHORELINE_SURGE_PODIUM_ROSETTE_ITEM_ID =
  'item:shoreline-surge-podium-rosette' as const;
export const MEADOW_CUP_TROPHY_ITEM_ID = 'item:meadow-cup-trophy' as const;
export const CRYSTAL_CUP_TROPHY_ITEM_ID = 'item:crystal-cup-trophy' as const;
export const MOSSY_HOLLOW_FINISHER_ITEM_ID = 'item:mossy-hollow-dash-finisher-ribbon' as const;
export const MOSSY_HOLLOW_PODIUM_ITEM_ID = 'item:mossy-hollow-dash-podium-rosette' as const;
export const GLOWFERN_SPRINT_FINISHER_ITEM_ID = 'item:glowfern-sprint-finisher-ribbon' as const;
export const GLOWFERN_SPRINT_PODIUM_ITEM_ID = 'item:glowfern-sprint-podium-rosette' as const;
export const WOODS_CUP_TROPHY_ITEM_ID = 'item:whispering-woods-cup-trophy' as const;
export const BROOK_BRIDGE_RUN_FINISHER_ITEM_ID = 'item:brook-bridge-run-finisher-ribbon' as const;
export const BROOK_BRIDGE_RUN_PODIUM_ITEM_ID = 'item:brook-bridge-run-podium-rosette' as const;
export const RAINBOW_LEAGUE_TROPHY_ITEM_ID = 'item:rainbow-league-trophy' as const;
export const RAINBOW_CUP_PENNANT_ITEM_ID = 'item:rainbow-cup-pennant' as const;

export const PETAL_PARADE_RIBBONS_DISCOVERY_ID = 'discovery:petal-parade-ribbons' as const;
export const MOONCAP_TRAIL_RIBBONS_DISCOVERY_ID = 'discovery:mooncap-trail-ribbons' as const;
export const GROTTO_GLOW_SPRINT_RIBBONS_DISCOVERY_ID =
  'discovery:grotto-glow-sprint-ribbons' as const;
export const MOSSY_HOLLOW_RIBBONS_DISCOVERY_ID = 'discovery:mossy-hollow-dash-ribbons' as const;
export const GLOWFERN_SPRINT_RIBBONS_DISCOVERY_ID = 'discovery:glowfern-sprint-ribbons' as const;
export const BROOK_BRIDGE_RUN_RIBBONS_DISCOVERY_ID = 'discovery:brook-bridge-run-ribbons' as const;
export const SHORELINE_SURGE_RIBBONS_DISCOVERY_ID = 'discovery:shoreline-surge-ribbons' as const;
export const RAINBOW_CUP_DISCOVERY_ID = 'discovery:rainbow-cup-complete' as const;
export const RAINBOW_CUP_COMPLETE_FLAG = 'flag:rainbow-cup-complete' as const;

export const R65_RACE_EXPANSION_ITEMS = [
  {
    id: MEADOW_CUP_TROPHY_ITEM_ID,
    name: 'Rainbow Meadow Cup Trophy',
    description: 'A golden trophy for finishing first overall in the Rainbow Meadow Cup.',
    category: 'collectable',
    icon: '🏆',
  },
  {
    id: CRYSTAL_CUP_TROPHY_ITEM_ID,
    name: 'Crystal Cup Trophy',
    description: 'A shining trophy for finishing first overall in the Crystal Cup.',
    category: 'collectable',
    icon: '🏆',
  },
  {
    id: WOODS_CUP_TROPHY_ITEM_ID,
    name: 'Whispering Woods Cup Trophy',
    description: 'A green and gold trophy for finishing first overall in the Whispering Woods Cup.',
    category: 'collectable',
    icon: '🏆',
  },
  {
    id: RAINBOW_LEAGUE_TROPHY_ITEM_ID,
    name: 'Rainbow League Trophy',
    description: 'A keepsake from the original Rainbow League.',
    category: 'collectable',
    icon: '🏆',
  },
  {
    id: PETAL_PARADE_FINISHER_RIBBON_ITEM_ID,
    name: 'Petal Parade Finisher Ribbon',
    description: 'A flower-bright ribbon for finishing Petal Parade. It can decorate your cottage.',
    category: 'decoration',
    icon: '🌸',
    discoveryId: PETAL_PARADE_RIBBONS_DISCOVERY_ID,
  },
  {
    id: PETAL_PARADE_PODIUM_ROSETTE_ITEM_ID,
    name: 'Petal Parade Podium Rosette',
    description: 'A sunny flower rosette for reaching the Petal Parade podium.',
    category: 'decoration',
    icon: '🏵️',
    discoveryId: PETAL_PARADE_RIBBONS_DISCOVERY_ID,
  },
  {
    id: MOONCAP_TRAIL_FINISHER_RIBBON_ITEM_ID,
    name: 'Mooncap Trail Finisher Ribbon',
    description: 'A moonlit woodland ribbon for finishing Mooncap Trail.',
    category: 'decoration',
    icon: '🍄',
    discoveryId: MOONCAP_TRAIL_RIBBONS_DISCOVERY_ID,
  },
  {
    id: MOONCAP_TRAIL_PODIUM_ROSETTE_ITEM_ID,
    name: 'Mooncap Trail Podium Rosette',
    description: 'A silver-green rosette for reaching the Mooncap Trail podium.',
    category: 'decoration',
    icon: '🌿',
    discoveryId: MOONCAP_TRAIL_RIBBONS_DISCOVERY_ID,
  },
  {
    id: GROTTO_GLOW_SPRINT_FINISHER_ITEM_ID,
    name: 'Grotto Glow Sprint Finisher Ribbon',
    description: 'An amethyst ribbon for finishing Grotto Glow Sprint.',
    category: 'decoration',
    icon: '💎',
    discoveryId: GROTTO_GLOW_SPRINT_RIBBONS_DISCOVERY_ID,
  },
  {
    id: GROTTO_GLOW_SPRINT_PODIUM_ITEM_ID,
    name: 'Grotto Glow Sprint Podium Rosette',
    description: 'A quartz rosette for reaching the Grotto Glow Sprint podium.',
    category: 'decoration',
    icon: '✦',
    discoveryId: GROTTO_GLOW_SPRINT_RIBBONS_DISCOVERY_ID,
  },
  {
    id: MOSSY_HOLLOW_FINISHER_ITEM_ID,
    name: 'Mossy Hollow Dash Finisher Ribbon',
    description: 'A moss-green ribbon for finishing Mossy Hollow Dash.',
    category: 'decoration',
    icon: '🍂',
    discoveryId: MOSSY_HOLLOW_RIBBONS_DISCOVERY_ID,
  },
  {
    id: MOSSY_HOLLOW_PODIUM_ITEM_ID,
    name: 'Mossy Hollow Dash Podium Rosette',
    description: 'A fern-and-gold rosette for reaching the Mossy Hollow Dash podium.',
    category: 'decoration',
    icon: '🍂',
    discoveryId: MOSSY_HOLLOW_RIBBONS_DISCOVERY_ID,
  },
  {
    id: GLOWFERN_SPRINT_FINISHER_ITEM_ID,
    name: 'Glowfern Sprint Finisher Ribbon',
    description: 'A mint ribbon for finishing Glowfern Sprint.',
    category: 'decoration',
    icon: '🌿',
    discoveryId: GLOWFERN_SPRINT_RIBBONS_DISCOVERY_ID,
  },
  {
    id: GLOWFERN_SPRINT_PODIUM_ITEM_ID,
    name: 'Glowfern Sprint Podium Rosette',
    description: 'A moon-green rosette for reaching the Glowfern Sprint podium.',
    category: 'decoration',
    icon: '🌿',
    discoveryId: GLOWFERN_SPRINT_RIBBONS_DISCOVERY_ID,
  },
  {
    id: BROOK_BRIDGE_RUN_FINISHER_ITEM_ID,
    name: 'Brook Bridge Run Finisher Ribbon',
    description: 'A river-blue ribbon for finishing Brook Bridge Run.',
    category: 'decoration',
    icon: '🌉',
    discoveryId: BROOK_BRIDGE_RUN_RIBBONS_DISCOVERY_ID,
  },
  {
    id: BROOK_BRIDGE_RUN_PODIUM_ITEM_ID,
    name: 'Brook Bridge Run Podium Rosette',
    description: 'A silver-and-blue rosette for reaching the Brook Bridge Run podium.',
    category: 'decoration',
    icon: '🌉',
    discoveryId: BROOK_BRIDGE_RUN_RIBBONS_DISCOVERY_ID,
  },
  {
    id: SHORELINE_SURGE_FINISHER_RIBBON_ITEM_ID,
    name: 'Shoreline Surge Finisher Ribbon',
    description: 'A sea-blue ribbon for finishing Skipper’s Starlight Beach course.',
    category: 'decoration',
    icon: '🐚',
    discoveryId: SHORELINE_SURGE_RIBBONS_DISCOVERY_ID,
  },
  {
    id: SHORELINE_SURGE_PODIUM_ROSETTE_ITEM_ID,
    name: 'Shoreline Surge Podium Rosette',
    description: 'A pearly rosette for reaching the Shoreline Surge podium.',
    category: 'decoration',
    icon: '🌊',
    discoveryId: SHORELINE_SURGE_RIBBONS_DISCOVERY_ID,
  },
  {
    id: RAINBOW_CUP_PENNANT_ITEM_ID,
    name: 'Valley Racing Pennant',
    description:
      'A five-colour Cottage decoration awarded for finishing the valley’s five original races.',
    category: 'decoration',
    icon: '🏆',
    discoveryId: RAINBOW_CUP_DISCOVERY_ID,
  },
] as const satisfies readonly ItemDefinition[];

export const R65_RACE_EXPANSION_DISCOVERIES = [
  {
    id: PETAL_PARADE_RIBBONS_DISCOVERY_ID,
    name: 'Petal Parade Ribbons',
    description: 'Flower-bright race ribbons earned on the Meadow’s playful petal course.',
    icon: '🌸',
    undiscoveredHint: 'Look for the pink Petal Parade gate at Rainbow Run.',
  },
  {
    id: MOONCAP_TRAIL_RIBBONS_DISCOVERY_ID,
    name: 'Mooncap Trail Ribbons',
    description:
      'Silver-green race ribbons from a winding run beneath the Whispering Woods canopy.',
    icon: '🍄',
    undiscoveredHint: 'A woodland race route appears after you have explored Whispering Woods.',
  },
  {
    id: GROTTO_GLOW_SPRINT_RIBBONS_DISCOVERY_ID,
    name: 'Grotto Glow Sprint Ribbons',
    description: 'Crystal keepsakes from racing through the glowing grotto.',
    icon: '💎',
    undiscoveredHint: 'Find the amethyst gate at Crystal Cup Raceway.',
  },
  {
    id: MOSSY_HOLLOW_RIBBONS_DISCOVERY_ID,
    name: 'Mossy Hollow Dash Ribbons',
    description: 'Forest keepsakes earned on the race through the mossy hollow.',
    icon: '🍂',
    undiscoveredHint: 'Find the amber race arch at Mooncap Grove.',
  },
  {
    id: GLOWFERN_SPRINT_RIBBONS_DISCOVERY_ID,
    name: 'Glowfern Sprint Ribbons',
    description: 'Luminous keepsakes earned on the route through the glowferns.',
    icon: '🌿',
    undiscoveredHint: 'Find the turquoise race arch at Mooncap Grove.',
  },
  {
    id: BROOK_BRIDGE_RUN_RIBBONS_DISCOVERY_ID,
    name: 'Brook Bridge Run Ribbons',
    description: 'River-blue keepsakes from racing over the Crystal Brook bridges.',
    icon: '🌉',
    undiscoveredHint: 'Look for the blue bridge gate at Crystal Cup Raceway.',
  },
  {
    id: SHORELINE_SURGE_RIBBONS_DISCOVERY_ID,
    name: 'Shoreline Surge Ribbons',
    description: 'Sea-blue race ribbons from Skipper’s dunes-to-Moonlit-Point shoreline course.',
    icon: '🐚',
    undiscoveredHint: 'Help Skipper finish the Starlight Beach route before looking for this race.',
  },
  {
    id: RAINBOW_CUP_DISCOVERY_ID,
    name: 'Valley Racing Pennant',
    description:
      'You finished the valley’s five original races and earned a pennant for your Cottage.',
    icon: '🏆',
    undiscoveredHint: 'Finish the five original valley races to earn this pennant.',
  },
] as const satisfies readonly DiscoveryDefinition[];
