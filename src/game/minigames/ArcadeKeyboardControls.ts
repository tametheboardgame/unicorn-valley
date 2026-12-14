import type Phaser from 'phaser';
import { bindSceneLifecycle } from '../scenes/SceneLifecycleScope';

export type ArcadeDirection = 'left' | 'right' | 'up' | 'down';

const DIRECTION_KEYS = new Map<string, ArcadeDirection>([
  ['ArrowLeft', 'left'],
  ['KeyA', 'left'],
  ['ArrowRight', 'right'],
  ['KeyD', 'right'],
  ['ArrowUp', 'up'],
  ['KeyW', 'up'],
  ['ArrowDown', 'down'],
  ['KeyS', 'down'],
]);

interface ArcadeKeyboardActions {
  action: () => void;
  back: () => void;
  primaryDirection?: ArcadeDirection;
  direction?: (direction: ArcadeDirection, repeat: boolean) => void;
}

export class ArcadeKeyboardControls {
  private readonly held = new Set<string>();

  public constructor(scene: Phaser.Scene, actions: ArcadeKeyboardActions) {
    const keyboard = scene.input.keyboard;
    const down = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (
        event.target instanceof HTMLElement &&
        event.target.closest('button,input,textarea,select,[contenteditable]')
      )
        return;
      const code = event.code;
      const direction = DIRECTION_KEYS.get(code);
      if (direction) {
        this.held.add(code);
        actions.direction?.(direction, event.repeat);
      }
      if (event.repeat) return;
      if (event.code === 'Escape') actions.back();
      else if (
        event.code === 'Space' ||
        event.code === 'Enter' ||
        (direction && direction === actions.primaryDirection)
      ) {
        event.preventDefault();
        actions.action();
      }
    };
    const up = (event: KeyboardEvent) => this.held.delete(event.code);
    const blur = () => this.clear();
    keyboard?.on('keydown', down);
    keyboard?.on('keyup', up);
    scene.game.events.on('blur', blur);
    bindSceneLifecycle(scene.events).own(() => {
      keyboard?.off('keydown', down);
      keyboard?.off('keyup', up);
      scene.game.events.off('blur', blur);
      this.clear();
    });
  }

  public get horizontal(): number {
    return (
      Number(this.held.has('ArrowRight') || this.held.has('KeyD')) -
      Number(this.held.has('ArrowLeft') || this.held.has('KeyA'))
    );
  }

  public get vertical(): number {
    return (
      Number(this.held.has('ArrowDown') || this.held.has('KeyS')) -
      Number(this.held.has('ArrowUp') || this.held.has('KeyW'))
    );
  }

  public clear(): void {
    this.held.clear();
  }
}
