import { SCENE_MANIFEST } from '../scenes/SceneManifest';

// Diagnostics and tests derive their inventory from the same manifest as scene loading.
// Runtime navigation attaches to the canonical walkable player and its actual collision map.
const walkable = (entry: (typeof SCENE_MANIFEST)[number]) =>
  entry.category === 'exploration' || entry.category === 'interior';

export const CLICK_NAVIGATION_SCENE_CLASSIFICATION = {
  supported: SCENE_MANIFEST.filter(walkable).map(({ key }) => key),
  intentionallyStatic: SCENE_MANIFEST.filter((entry) => !walkable(entry)).map(({ key }) => key),
} as const;
