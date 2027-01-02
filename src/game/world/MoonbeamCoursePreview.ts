import { greens, type Green } from '../minigames/MoonbeamCourse';
import { ballAt } from '../minigames/MoonbeamPhysics';
import { paintGreen } from '../ui/MoonbeamGreen';

export function moonbeamPreviewCourse(number: number): Green {
  const green = greens[number - 1];
  if (!green) throw new Error(`Unknown Moonbeam hole ${number}`);
  return green;
}

// Miniature of the actual playable course. The tabletop's vertical projection
// is deliberately shallower than the full-screen game, but every rail,
// obstacle, bridge, portal, tee and cup keeps its authoritative relative position.
export function paintMoonbeamCoursePreview(
  context: CanvasRenderingContext2D,
  number: number,
  width: number,
  height: number,
  mirror: boolean,
): void {
  const green = moonbeamPreviewCourse(number);
  context.save();
  context.scale(width / 960, height / 500);
  context.translate(30, 30);
  if (mirror) {
    context.translate(900, 0);
    context.scale(-1, 1);
  }
  paintGreen(context, green, ballAt(green.tee), 0, null, false, true);
  context.restore();
}
