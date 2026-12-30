import Phaser from 'phaser';

// A shop wall, chess set or flower bed has dozens of children. Phaser submits
// them all even when the entire group is beyond the camera. These are fixed
// world-space decorations. Keep them in the display list for depth and input.
class VillageScenery extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    objects: Phaser.GameObjects.GameObject[],
    private readonly reach: number,
  ) {
    super(scene, x, y, objects);
  }

  override willRender(camera: Phaser.Cameras.Scene2D.Camera): boolean {
    if (!super.willRender(camera)) return false;
    // Other transforms need their own bounds. Defer to Phaser in those cases.
    if (
      this.parentContainer ||
      this.rotation ||
      ('rotation' in camera && camera.rotation !== 0) ||
      this.scaleX !== 1 ||
      this.scaleY !== 1 ||
      this.scrollFactorX !== 1 ||
      this.scrollFactorY !== 1
    )
      return true;
    const view = camera.worldView;
    const r = this.reach;
    return (
      this.x + r >= view.left &&
      this.x - r <= view.right &&
      this.y + r >= view.top &&
      this.y - r <= view.bottom
    );
  }
}

// Reach includes the outermost painted stroke from the group's origin.
// Graphics paths don't report their visual extent through Container.getBounds.
export function villageScenery(
  scene: Phaser.Scene,
  x: number,
  y: number,
  objects: Phaser.GameObjects.GameObject[],
  reach: number,
) {
  return scene.add.existing(new VillageScenery(scene, x, y, objects, reach));
}
