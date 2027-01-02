import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

// Use the Arcade build shipped alongside the pinned Phaser entry point.
// gameConfig enables Arcade physics only. Keep one engine for all scenes.
const phaserDist = dirname(createRequire(import.meta.url).resolve('phaser'));

// Phaser 4.2.1 interpolates the texture slot across a quad. Exact equality
// loses fragments on some GPUs, especially when an atlas changes batch order.
// Accept the nearest slot without reducing the texture count or splitting draws.
// Remove this workaround when the pinned Arcade shader handles this upstream.
const textureSlots = {
  name: 'everhorn-phaser-texture-slots',
  transform(source: string, id: string) {
    if (!id.endsWith('/phaser/dist/phaser-arcade-physics.js')) return null;
    const comparison = 'outTexDatum == float(INDEX)';
    if (!source.includes(comparison)) {
      throw new Error('Review the Phaser texture-slot workaround against the new Arcade shader.');
    }
    return source.replace(comparison, 'abs(outTexDatum - float(INDEX)) < 0.5');
  },
};

export default defineConfig({
  plugins: [textureSlots],
  optimizeDeps: { rolldownOptions: { plugins: [textureSlots] } },
  resolve: {
    alias: [
      {
        find: /^phaser$/,
        replacement: fileURLToPath(new URL('./phaser-arcade.mjs', import.meta.url)),
      },
      { find: /^phaser-arcade-vendor$/, replacement: join(phaserDist, 'phaser-arcade-physics.js') },
    ],
  },
  base: '/',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            // These modules already load together before first play.
            // Keep their shared story logic together without pulling in scenes.
            // Cup access now also reads Adventure facts from the catalogue/launcher.
            // Co-locate that existing progression logic instead of splitting an
            // extra startup chunk merely because it has another caller.
            {
              name: 'valley-progression',
              includeDependenciesRecursively: false,
              test: /src[\\/]game[\\/](?:home[\\/]FriendVisitService|quests[\\/]QuestEngine|world[\\/]CoreNpcPresenceService|story[\\/](?:PipEggArc|ValleyLightsProgress|MarigoldPicnicStory|NovaFirstRaceStory)|racing[\\/](?:RaceHubCups|RaceProgression|RainbowCup)|minigames[\\/]crystalarium[\\/]CrystalariumGrottoGate)\.ts$/,
              priority: 15,
            },
            // Group arcade art and rules without pulling scene constructors into a dependency cycle.
            {
              name: 'arcade-art-and-rules',
              includeDependenciesRecursively: false,
              test: /src[\\/]game[\\/](?:activities|minigames|ui|world|audio)[\\/](?:ActivityAudio|StarlightArcadeArt|ArcadeArt|CritterCrossingArt|CritterCrossingLevels|CritterCrossingRules|ArcadeShopArt|ArcadeShopView|CloudClawRules|PierPulseRules|PearlPitchRules|MoonlightMazeRules|LanternDartsRules|ArcadeLayout|TidepoolArt|CabinetArt|PierPuckArt|PierPuckLayout|PierPuckRules|TidepoolBilliardsRules|ArcadeTablePhysics)\.ts$/,
              priority: 15,
            },
            // Resident art and occupancy are shared by deferred world/indoor
            // scenes. Keep their small presentation modules together rather
            // than creating separate requests for each helper.
            {
              name: 'resident-scene-presentation',
              includeDependenciesRecursively: false,
              test: /src[\\/]game[\\/](?:scenes[\\/]VillageInteriorResidentPresentation|population[\\/]VillageInteriorOccupancy|visual[\\/]VillageCoreResidentArt|dialogue[\\/]SupportingDialoguePortrait)\.ts$/,
              priority: 15,
            },
            // Physical door thresholds and walkable interiors share this
            // deferred traversal boundary, without grouping scene constructors.
            {
              name: 'walkable-interior-runtime',
              includeDependenciesRecursively: false,
              test: /src[\\/]game[\\/](?:interaction[\\/]createWalkInDoorTargets|scenes[\\/]WalkableInteriorRuntime)\.ts$/,
              priority: 15,
            },
            // Small race art helpers share the deferred race/course boundary.
            // PT49's common surf board adds no separate request for its second
            // caller, and no scene constructor is pulled into this group.
            {
              name: 'race-course-art',
              includeDependenciesRecursively: false,
              test: /src[\\/]game[\\/](?:racing[\\/](?:SurfRaceArt|PaintedRaceRacers|RaceCourseGateArt)|visual[\\/]SunriseSpiralArt)\.ts$/,
              priority: 15,
            },
            // Keep golf separate from the downstairs arcade presentation.
            {
              name: 'moonbeam-golf',
              includeDependenciesRecursively: false,
              test: /src[\\/]game[\\/](?:(?:ui|economy|minigames)[\\/]Moonbeam[^/]+|world[\\/](?:StarlightArcadeMap|MoonbeamCoursePreview))\.ts$/,
              priority: 15,
            },
            // The world listener loads these together. Coral also settles the
            // first-page reward during the notebook save.
            {
              name: 'economy-rewards',
              includeDependenciesRecursively: false,
              test: /src[\\/]game[\\/]economy[\\/]EconomyReward(?:Policy|Service|WorldManager)\.ts$/,
              priority: 15,
            },
            // Keep the two tiny purchase helpers together, outside startup.
            {
              name: 'shop-helpers',
              test: /src[\\/]game[\\/]economy[\\/](?:ShopPurchaseTapGuard|ArcadeTicketBalance)\.ts$/,
              priority: 15,
            },
            // These dependency-free compatibility entrypoints only re-export
            // StartupSharedRuntime. Keep their otherwise separate empty output
            // chunks together as the catalogue gains genuine new lazy scenes.
            // This retains the fixed JavaScript chunk budget without loading
            // deferred gameplay scenes before they are requested.
            {
              name: 'startup-runtime-forwarders',
              test: /src[\\/]game[\\/](?:accessibility[\\/]AccessibilitySettings|discovery[\\/]DiscoveryService|interaction[\\/](?:InteractionModalState|InteractionTargeting)|inventory[\\/]InventoryService|input[\\/](?:PointerTouchInputAdapter|ExplorationGallop)|relationships[\\/]RelationshipService|scenes[\\/]SceneKeys|ui[\\/](?:UiPrimitives|TransientFeedbackCoordinator)|world[\\/]WorldDepth|save[\\/]saveLocationCheckpoint)\.ts$/,
              priority: 15,
            },
            {
              name: 'phaser',
              test: /phaser-arcade\.mjs$|node_modules[\\/]phaser/,
              priority: 20,
            },
            // These UI, scene painting and canvas helpers already participate in the initial
            // graph. Co-locate them without pulling in deferred scenes.
            {
              name: 'shared-ui-presentation',
              test: /src[\\/]game[\\/](?:ui[\\/](?:ConceptUi|UiGlossPlate|uiTheme|CharacterNameTag)|visual[\\/](?:PaintedCanvasTexture|PaintedGraphicsTexture)|world[\\/](?:InteriorPainting|WorldScenery))\.ts$/,
              priority: 10,
            },
            // All these map modules are already referenced by the initial world or
            // Continue routing, or the SOUND-02 canonical spatial-source sampler.
            // Co-locate their data to reduce request overhead and
            // repeated gzip dictionaries. Also include the dependency-free race
            // identifiers and scene contract/lifecycle helpers, which otherwise emit tiny
            // separate chunks. The generated audio catalogue is already needed by
            // playback at startup; co-locate it while keeping voice scripts lazy.
            // None of these modules imports any deferred gameplay.
            // The growing local voice metadata travels only when a dialogue actually
            // needs it; group the generated voice data with its existing lazy resolver.
            {
              name: 'voiceBindings',
              includeDependenciesRecursively: false,
              test: /src[\\/](?:content[\\/]voiceBindings|generated[\\/]voiceCatalogue)\.ts$/,
              priority: 15,
            },
            {
              name: 'game-core-shared',
              test: /src[\\/](?:generated[\\/]worldAudioCatalogue|content[\\/]r5RaceIds|game[\\/](?:economy[\\/]formatShimmers|audio[\\/]LegacyNpcSpeech|minigames[\\/]StarlightReelsRules|config[\\/]gameConstants|scenes[\\/](?:SceneCompositionContract|SceneLifecycleScope)|visual[\\/]NovaPresentation|world[\\/](?:WorldArrivalState|RainbowMeadowMap|StarlightBeachLocation|CottageInteriorMap|CrystalBrookMap|MoonflowerGladeMap|SunbeamVillageMap|SunbeamVillageLayout|WhisperingWoodsMap)))\.ts$/,
              priority: 10,
            },
          ],
        },
      },
    },
  },
});
