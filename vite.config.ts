import { defineConfig } from 'vite';

export default defineConfig({
  base: '/',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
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
              test: /node_modules[\\/]phaser/,
              priority: 20,
            },
            // These three UI presentation helpers already participate in the initial
            // graph. Co-locate them without pulling in deferred scenes.
            {
              name: 'shared-ui-presentation',
              test: /src[\\/]game[\\/]ui[\\/](?:ConceptUi|UiGlossPlate|uiTheme)\.ts$/,
              priority: 10,
            },
            // The Cup ceremony directly uses the painted racer compositor, and
            // both are racing presentation helpers. Keep the two small shared
            // modules together without including a deferred scene in this group.
            {
              name: 'race-presentation-shared',
              test: /src[\\/]game[\\/]racing[\\/](?:PaintedRaceRacers|RaceCupVictory)\.ts$/,
              priority: 10,
            },
            // All these map modules are already referenced by the initial world or
            // Continue routing. Co-locate their data to reduce request overhead and
            // repeated gzip dictionaries, without pulling in deferred scene code.
            {
              name: 'game-core-shared',
              test: /src[\\/]game[\\/](?:config[\\/]gameConstants|visual[\\/]NovaPresentation|world[\\/](?:WorldArrivalState|RainbowMeadowMap|StarlightBeachLocation|CottageInteriorMap|MoonflowerGladeMap|SunbeamVillageMap|SunbeamVillageLayout|WhisperingWoodsMap))\.ts$/,
              priority: 10,
            },
          ],
        },
      },
    },
  },
});
