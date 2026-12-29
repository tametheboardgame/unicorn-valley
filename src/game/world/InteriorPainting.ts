import {
  getBrowserAtmosphericTimeService,
  type AtmosphericTimeState,
} from '../atmosphere/AtmosphericTimeService';
import Phaser from 'phaser';
import { bindSceneLifecycle } from '../scenes/SceneLifecycleScope';

type Paint = string | CanvasGradient;
export const timber = '#734032';
export const honey = '#ffce78';
export const cream = '#fff3ce';

/** Draw each piece once at its world size. No per-frame canvas work, no textures held after exit. */
export function interiorPainting(scene: Phaser.Scene, prefix: string) {
  const scope = bindSceneLifecycle(scene.events);
  return (
    part: string,
    x: number,
    y: number,
    width: number,
    height: number,
    depth: number,
    draw: (brush: InteriorBrush, time: AtmosphericTimeState) => void,
    followClock = false,
  ) => {
    const name = prefix + ':' + part;
    // Paint before registering the CanvasTexture. Phaser uploads the canvas
    // when addCanvas runs; creating a blank texture and then refreshing it
    // submits the same surface twice. Keep the existing scene-owned lifetime.
    const pool = Phaser.Display.Canvas.CanvasPool;
    const canvas = pool.create(scene.textures, width, height, Phaser.CANVAS, true);
    const c = canvas.getContext('2d', { willReadFrequently: true });
    if (!c) {
      pool.remove(canvas);
      throw new Error('Cannot paint ' + name);
    }
    const paint = (time: AtmosphericTimeState) => {
      c.save();
      try {
        c.lineCap = 'round';
        c.lineJoin = 'round';
        draw(new InteriorBrush(c), time);
      } finally {
        c.restore();
      }
    };
    const clock = followClock ? getBrowserAtmosphericTimeService() : null;
    let texture: Phaser.Textures.CanvasTexture;
    try {
      paint(clock?.getState() ?? 'morning');
      const registered = scene.textures.addCanvas(name, canvas);
      if (!registered) throw new Error('Cannot paint ' + name);
      texture = registered;
    } catch (error) {
      pool.remove(canvas);
      throw error;
    }
    scope.own(() => scene.textures.remove(name));
    if (clock) {
      scope.own(
        clock.subscribe((time) => {
          paint(time);
          texture.refresh();
        }),
      );
    }
    return scene.add.image(x, y, name).setName(name).setDepth(depth);
  };
}

export class InteriorBrush {
  constructor(readonly c: CanvasRenderingContext2D) {}
  gradient(top: number, bottom: number, ...colours: string[]) {
    const g = this.c.createLinearGradient(0, top, 0, bottom);
    colours.forEach((colour, i) => {
      g.addColorStop(i / (colours.length - 1), colour);
    });
    return g;
  }
  private finish(fill: Paint, stroke?: string, weight = 3) {
    this.c.fillStyle = fill;
    this.c.fill();
    if (stroke) {
      this.c.strokeStyle = stroke;
      this.c.lineWidth = weight;
      this.c.stroke();
    }
  }
  box(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    fill: Paint,
    stroke?: string,
    weight?: number,
  ) {
    this.c.beginPath();
    this.c.roundRect(x, y, w, h, r);
    this.finish(fill, stroke, weight);
  }
  oval(
    x: number,
    y: number,
    rx: number,
    ry: number,
    fill: Paint,
    stroke?: string,
    weight?: number,
    angle = 0,
  ) {
    this.c.beginPath();
    this.c.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    this.finish(fill, stroke, weight);
  }
  line(colour: string, width: number, ...xy: number[]) {
    const c = this.c;
    c.beginPath();
    c.moveTo(xy[0], xy[1]);
    for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.stroke();
  }
  path(d: string, fill: Paint, stroke?: string, weight = 3) {
    const p = new Path2D(d);
    this.c.fillStyle = fill;
    this.c.fill(p);
    if (stroke) {
      this.c.strokeStyle = stroke;
      this.c.lineWidth = weight;
      this.c.stroke(p);
    }
  }
  glow(x: number, y: number, r: number, colour: string) {
    const g = this.c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, colour);
    g.addColorStop(1, colour.slice(0, 7) + '00');
    this.oval(x, y, r, r, g);
  }
  star(x: number, y: number, r: number, colour = cream) {
    this.c.save();
    this.c.translate(x, y);
    this.c.scale(r / 10, r / 10);
    this.path('M0 -12 Q2 -2 9 0 Q2 2 0 12 Q-2 2 -9 0 Q-2 -2 0 -12', colour);
    this.c.restore();
  }
  flower(x: number, y: number, r: number, colour: string, centre = '#ffcc55', count = 6) {
    for (let i = 0; i < count; i++) {
      const t = (i * 2 * Math.PI) / count;
      this.oval(
        x + Math.cos(t) * r * 0.56,
        y + Math.sin(t) * r * 0.56,
        r * 0.53,
        r * 0.34,
        colour,
        undefined,
        0,
        t,
      );
    }
    this.oval(x, y, r * 0.36, r * 0.36, centre);
    this.oval(x - r * 0.1, y - r * 0.14, r * 0.15, r * 0.12, cream);
  }
  foliage(x: number, y: number, r: number, colour: string) {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      this.oval(
        x + Math.sin(a) * r * 0.68,
        y + Math.cos(a) * r * 0.41,
        r * 0.54,
        r * 0.24,
        i % 2 ? '#358775' : '#77b860',
        '#316853',
        1.5,
        a - 1.2,
      );
    }
    for (const [u, v] of [
      [-0.67, 0.05],
      [0.42, -0.42],
      [0.18, 0.21],
    ])
      this.flower(x + u * r, y + v * r, r * 0.36, colour);
  }
  boards(width: number, top: number, bottom: number, course: number, light: string, dark: string) {
    for (let y = top, i = 0; y < bottom; y += course, i++) {
      this.box(0, y, width, course, 0, this.gradient(y, y + course, light, dark), '#63374769', 2);
      this.line('#ffefbc83', 3, 0, y + 3, width, y + 3);
      for (let x = (i * 149) % 374; x < width; x += 374) {
        this.line('#70394760', 2, x, y, x, y + course);
        for (const dx of [-8, 8]) this.oval(x + dx, y + 11, 2, 2, '#61304977');
        this.oval(x + 70, y + course * 0.62, 18, 3, '#70384114', '#70384120', 2);
        this.line('#fff4c836', 2, x + 36, y + 16, x + 117, y + 14, x + 185, y + 16);
        this.line('#6537411c', 2, x + 116, y + 33, x + 235, y + 31, x + 300, y + 34);
      }
    }
  }
}
