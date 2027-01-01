import type Phaser from 'phaser';
import {
  RACE_MUSIC_ACTIVE,
  resolveInteractionSfxCue,
  resolveMusicContext,
} from '../../content/audioBindings';
import { gameEventBus } from '../events/GameEventBus';
import { preventPhaserPointerInput } from '../input/PointerTouchInputAdapter';
import { moonflowerStreamAudibility } from './SpatialAmbience';
import { getVerticalSliceAudio, type VerticalSliceSfx } from './VerticalSliceAudio';

const EVENT_CUES = [
  ['CHARACTER_TALKED', 'dialogue'],
  ['ITEM_COLLECTED', 'collect'],
  ['DISCOVERY_UNLOCKED', 'discovery'],
  ['QUEST_COMPLETED', 'quest-complete'],
  ['RELATIONSHIP_CHANGED', 'friendship'],
  ['HOME_DECORATION_CHANGED', 'decoration'],
] as const;

class AudioWorldManager {
  private readonly audio = getVerticalSliceAudio();
  private readonly attachedScenes = new WeakSet<Phaser.Scene>();
  private lastCue?: VerticalSliceSfx;
  private lastCueAt = 0;
  private lastSpatialScene: Phaser.Scene | null = null;
  private lastSpatialSample = -Infinity;

  public constructor(private readonly game: Phaser.Game) {
    const button = document.querySelector<HTMLButtonElement>('.global-mute-button');
    if (button) {
      preventPhaserPointerInput(button);
      // A pointer press must not leave Enter or Space targeting the mute button during play.
      const isolateActivationKey = (event: KeyboardEvent) => {
        if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
      };
      button.addEventListener('keydown', isolateActivationKey);
      button.addEventListener('keyup', isolateActivationKey);
      button.addEventListener('click', (event) => {
        if (event.detail > 0) button.blur();
        const muted = this.audio.getSettings().muted;
        this.audio.updateSettings({ muted: !muted });
        if (muted) void this.audio.unlock();
      });
      button.hidden = false;
    }
    const unsubscribe = this.audio.subscribeSettings(({ muted }) => {
      this.game.sound.mute = muted;
      if (button) {
        button.setAttribute('aria-pressed', String(muted));
        button.title = muted ? 'Unmute game audio' : 'Mute game audio';
      }
    });
    game.events.once('destroy', () => {
      unsubscribe();
      button?.remove();
    });
    for (const [event, cue] of EVENT_CUES) {
      gameEventBus.on(event, () => this.play(cue));
    }
    gameEventBus.on('INTERACTION_ACTIVATED', (event) => {
      const cue =
        resolveInteractionSfxCue(event.interactionId) ??
        (event.actionKind === 'talk' || event.resultType === 'dialogue'
          ? 'dialogue'
          : event.actionKind === 'enter'
            ? 'door'
            : null);
      if (cue) {
        this.play(cue);
      }
    });
    const recoverAudio = () => void this.audio.unlock();
    globalThis.addEventListener?.('pointerdown', recoverAudio, {
      once: true,
      capture: true,
    });
    globalThis.addEventListener?.('keydown', recoverAudio, { once: true });
    game.events.on('poststep', this.update, this);
  }

  private update(): void {
    let musicSceneKey: string | undefined;
    let musicScene: Phaser.Scene | null = null;
    let raceActive = true;
    for (const scene of this.game.scene.getScenes(true)) {
      if (!scene) continue;
      if (!this.attachedScenes.has(scene)) {
        scene.input.on('gameobjectdown', this.onGameObjectDown, this);
        scene.events.once('shutdown', () => this.attachedScenes.delete(scene));
        this.attachedScenes.add(scene);
      }
      const context = resolveMusicContext(scene.scene.key);
      if (context) {
        musicSceneKey = scene.scene.key;
        musicScene = scene;
        raceActive = context !== 'race' || scene.data.get(RACE_MUSIC_ACTIVE) === true;
      }
    }
    if (musicSceneKey) {
      this.audio.enterScene(musicSceneKey, raceActive);
      if (
        musicScene &&
        (musicSceneKey === 'MoonflowerGladeScene' || musicSceneKey === 'MoonflowerPatchScene')
      ) {
        // Sample at 10 Hz rather than creating work in the render loop. The
        // WebAudio gain smooths the updates as the unicorn moves.
        const now = this.game.loop.time;
        if (this.lastSpatialScene !== musicScene || now - this.lastSpatialSample >= 100) {
          this.lastSpatialScene = musicScene;
          this.lastSpatialSample = now;
          const player = musicScene.children.getByName('world-player-unicorn') as
            | (Phaser.GameObjects.GameObject & { x?: number })
            | null;
          const view = musicScene.cameras.main.worldView;
          const gain =
            player && typeof player.x === 'number'
              ? moonflowerStreamAudibility(player.x, view.left, view.right)
              : 0;
          this.audio.setAmbienceSpatialGain(musicSceneKey, gain);
        }
      } else {
        this.lastSpatialScene = null;
      }
    }
  }

  private onGameObjectDown(
    _pointer: Phaser.Input.Pointer,
    gameObject: Phaser.GameObjects.GameObject,
  ): void {
    const name = gameObject.name;
    if (/interaction|^race-jump-control$/.test(name)) {
      return;
    }
    const text = (gameObject as Phaser.GameObjects.GameObject & { text?: unknown }).text;
    const label = typeof text === 'string' ? text : name;
    this.play(/(?:←|back|cancel|close)/i.test(label) ? 'ui-back' : 'ui');
  }

  private play(cue: VerticalSliceSfx): void {
    const now = Date.now();
    if (cue === this.lastCue && now - this.lastCueAt < 120) {
      return;
    }
    this.lastCue = cue;
    this.lastCueAt = now;
    this.audio.playSfx(cue);
  }
}

let manager: AudioWorldManager | undefined;

export function getAudioWorldManager(game: Phaser.Game): AudioWorldManager {
  manager ??= new AudioWorldManager(game);
  return manager;
}
