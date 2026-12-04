import type Phaser from 'phaser';
import {
  RACE_MUSIC_ACTIVE,
  resolveInteractionSfxCue,
  resolveMusicContext,
} from '../../content/audioBindings';
import { gameEventBus } from '../events/GameEventBus';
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

  public constructor(private readonly game: Phaser.Game) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'global-mute-button';
    button.setAttribute('aria-label', 'Mute game audio');
    // These fixed paths are shared by the on and muted icon states.
    button.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path class="sound-waves" d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/><path class="sound-off" d="m15 9 6 6m0-6-6 6"/></svg>';
    button.addEventListener('click', () => {
      const muted = this.audio.getSettings().muted;
      this.audio.updateSettings({ muted: !muted });
      if (muted) void this.audio.unlock();
    });
    (document.getElementById('game-shell') ?? document.body).append(button);
    const unsubscribe = this.audio.subscribeSettings(({ muted }) => {
      this.game.sound.mute = muted;
      button.setAttribute('aria-pressed', String(muted));
      button.title = muted ? 'Unmute game audio' : 'Mute game audio';
    });
    game.events.once('destroy', () => {
      unsubscribe();
      button.remove();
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
        raceActive = context !== 'race' || scene.data.get(RACE_MUSIC_ACTIVE) === true;
      }
    }
    if (musicSceneKey) this.audio.enterScene(musicSceneKey, raceActive);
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
