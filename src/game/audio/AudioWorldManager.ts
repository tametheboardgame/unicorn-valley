import type Phaser from 'phaser';
import {
  type AmbienceAssetId,
  RACE_MUSIC_ACTIVE,
  resolveInteractionSfxCue,
  resolveMusicContext,
} from '../../content/audioBindings';
import { PEBBLE_FOUNTAIN_REPAIRED_FLAG } from '../../content/r4PebbleStory';
import { getBrowserSaveService } from '../save/browserSaveService';
import { gameEventBus } from '../events/GameEventBus';
import { preventPhaserPointerInput } from '../input/PointerTouchInputAdapter';
import { bindRewardSfxEvents, type SfxOrigin } from './SemanticSfx';
import { FootstepCadence } from './FootstepCadence';
import { worldFootstepSurface } from './WorldFootstepSurface';
import { fountainStateGain, worldAmbienceAudibility } from './SpatialAmbience';
import { getVerticalSliceAudio, type VerticalSliceSfx } from './VerticalSliceAudio';

const EVENT_CUES = [
  ['CHARACTER_TALKED', 'dialogue'],
  ['RELATIONSHIP_CHANGED', 'friendship'],
  ['HOME_DECORATION_CHANGED', 'decoration'],
] as const;

class AudioWorldManager {
  private readonly audio = getVerticalSliceAudio();
  private readonly attachedScenes = new WeakSet<Phaser.Scene>();
  private lastCue?: VerticalSliceSfx;
  private lastCueAt = 0;
  private lastSpatialScene: Phaser.Scene | null = null;
  private lastSpatialInterior: string | null = null;
  private lastSpatialSample = -Infinity;
  private fountainRepaired = false;
  private readonly hoofCadence = new FootstepCadence();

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
    const eventUnsubscriptions = [
      gameEventBus.on('WORLD_FLAG_CHANGED', ({ flagId, value }) => {
        if (flagId === PEBBLE_FOUNTAIN_REPAIRED_FLAG) this.fountainRepaired = value;
      }),
      bindRewardSfxEvents(gameEventBus, (cue) => this.audio.playSfx(cue, 'event')),
      ...EVENT_CUES.map(([event, cue]) => gameEventBus.on(event, () => this.play(cue, 'event'))),
    ];
    eventUnsubscriptions.push(
      gameEventBus.on('INTERACTION_ACTIVATED', (event) => {
        const cue =
          resolveInteractionSfxCue(event.interactionId) ??
          (event.actionKind === 'talk' || event.resultType === 'dialogue'
            ? 'dialogue'
            : event.actionKind === 'enter'
              ? 'door'
              : null);
        if (cue) {
          this.play(cue, 'event');
        }
      }),
    );
    game.events.once('destroy', () => {
      unsubscribe();
      for (const stop of eventUnsubscriptions) stop();
      button?.remove();
      if (manager === this) manager = undefined;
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
    if (musicSceneKey && musicScene) {
      const interior =
        musicSceneKey === 'VillageInteriorScene' || musicSceneKey === 'R6VillageInteriorScene'
          ? musicScene.data.get('village-interior-id')
          : null;
      const interiorId = typeof interior === 'string' ? interior : null;
      this.audio.enterScene(musicSceneKey, raceActive, interiorId);
      // Sample canonical geometry at 10Hz, never re-fetch/decode or recreate
      // nodes in the render loop. The WebAudio gain smooths the updates.
      const now = this.game.loop.time;
      if (
        this.lastSpatialScene !== musicScene ||
        this.lastSpatialInterior !== interiorId ||
        now - this.lastSpatialSample >= 100
      ) {
        if (this.lastSpatialScene !== musicScene && musicSceneKey === 'SunbeamVillageScene') {
          const saved = getBrowserSaveService().loadWithResult({ repairStorage: false });
          this.fountainRepaired = saved.save?.world.flags[PEBBLE_FOUNTAIN_REPAIRED_FLAG] === true;
        }
        this.lastSpatialScene = musicScene;
        this.lastSpatialInterior = interiorId;
        this.lastSpatialSample = now;
        const player = musicScene.children.getByName(
          'world-player-unicorn',
        ) as Phaser.Physics.Arcade.Sprite | null;
        const position =
          player && typeof player.x === 'number' && typeof player.y === 'number'
            ? { x: player.x, y: player.y }
            : null;
        const velocity = player?.body && 'velocity' in player.body ? player.body.velocity : null;
        const settings = this.audio.getSettings();
        if (
          !player ||
          !position ||
          !player.active ||
          !player.visible ||
          !velocity ||
          settings.muted ||
          !settings.sfxEnabled ||
          settings.masterVolume === 0 ||
          settings.sfxVolume === 0 ||
          (typeof document !== 'undefined' && document.hidden)
        ) {
          this.hoofCadence.reset();
          this.audio.stopHoofsteps();
        } else if (
          this.hoofCadence.sample(player, position, now, Math.hypot(velocity.x, velocity.y) > 30)
        ) {
          const cue = worldFootstepSurface(musicSceneKey, position);
          if (cue) this.audio.playSfx(cue);
        }
        const layers = this.audio.getAmbienceLayers(musicSceneKey);
        if (layers.some((layer) => layer.source !== 'constant')) {
          const view = musicScene.cameras.main.worldView;
          const gains: Partial<Record<AmbienceAssetId, number>> = {};
          for (const layer of layers) {
            if (layer.source !== 'constant')
              gains[layer.id] =
                worldAmbienceAudibility(layer.source, position, view) *
                (layer.source === 'fountain' ? fountainStateGain(this.fountainRepaired) : 1);
          }
          this.audio.setAmbienceSpatialGains(musicSceneKey, gains);
        }
      }
    } else {
      // If a scene was replaced by a context-free screen rather than a new
      // world, stop its bed without discarding playlist continuity.
      if (this.lastSpatialScene) {
        this.audio.suspendAmbience(this.lastSpatialScene.scene.key);
        this.hoofCadence.reset();
        this.audio.stopHoofsteps();
      }
      this.lastSpatialScene = null;
      this.lastSpatialInterior = null;
    }
  }

  private onGameObjectDown(
    _pointer: Phaser.Input.Pointer,
    gameObject: Phaser.GameObjects.GameObject,
  ): void {
    const name = gameObject.name;
    if (
      gameObject.getData('activity-owned-audio') === true ||
      /interaction|^race-jump-control$/.test(name)
    ) {
      return;
    }
    const text = (gameObject as Phaser.GameObjects.GameObject & { text?: unknown }).text;
    const label = typeof text === 'string' ? text : name;
    this.play(/(?:←|back|cancel|close)/i.test(label) ? 'ui-back' : 'ui');
  }

  private play(cue: VerticalSliceSfx, origin: SfxOrigin = 'direct'): void {
    const now = Date.now();
    if (cue === this.lastCue && now - this.lastCueAt < 120) {
      return;
    }
    this.lastCue = cue;
    this.lastCueAt = now;
    this.audio.playSfx(cue, origin);
  }
}

let manager: AudioWorldManager | undefined;

export function getAudioWorldManager(game: Phaser.Game): AudioWorldManager {
  manager ??= new AudioWorldManager(game);
  return manager;
}
