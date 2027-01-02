import {
  type AmbienceAssetId,
  type AmbienceLayer,
  type AmbienceSource,
  MAX_AMBIENCE_LAYERS,
} from '../../content/audioBindings';
import { MOONFLOWER_STREAM_FISHING_HOOK } from '../atmosphere/MoonflowerStreamLifeModel';
import { COTTAGE_INTERIOR_MAP } from '../world/CottageInteriorMap';
import {
  CRYSTAL_BROOK_UPSTREAM_CASCADE,
  CRYSTAL_BROOK_WATERCOURSE,
} from '../world/CrystalBrookMap';
import { BEACH_COAST } from '../world/StarlightBeachMap';
import { SUNBEAM_VILLAGE_LAYOUT } from '../world/SunbeamVillageLayout';

/** Repaired fountain flows strongly; an unrepaired basin only has a soft trickle. */
export function fountainStateGain(repaired: boolean): number {
  return repaired ? 1 : 0.22;
}

function smoothstep(value: number): number {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

/** Distance to the nearest bank, not the centre of the map. Once the water is
 * outside the camera view, only a very faint tail remains, then silence. */
export function moonflowerStreamAudibility(
  playerX: number,
  viewLeft: number,
  viewRight: number,
): number {
  if (![playerX, viewLeft, viewRight].every(Number.isFinite) || viewRight <= viewLeft) return 0;
  const { left, right } = MOONFLOWER_STREAM_FISHING_HOOK.bounds;
  const distance = Math.max(0, left - playerX, playerX - right);
  const visibleWidth = viewRight - viewLeft;
  const reach = Math.max(260, Math.min(780, visibleWidth * 0.54));
  const offscreenDistance = Math.max(0, left - viewRight, viewLeft - right);
  const distanceGain = 1 - smoothstep(distance / reach);
  const visibilityGain = 1 - smoothstep(offscreenDistance / 120);
  return distanceGain * visibilityGain;
}

export interface AmbiencePoint {
  x: number;
  y: number;
}
export interface AmbienceView {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
type AmbienceBounds = AmbienceView;

function pointBounds(
  x: number,
  y: number,
  halfWidth: number,
  halfHeight = halfWidth,
): AmbienceBounds {
  return { left: x - halfWidth, right: x + halfWidth, top: y - halfHeight, bottom: y + halfHeight };
}

function pointDistance(point: AmbiencePoint, bounds: AmbienceBounds): number {
  return Math.hypot(
    Math.max(0, bounds.left - point.x, point.x - bounds.right),
    Math.max(0, bounds.top - point.y, point.y - bounds.bottom),
  );
}

function viewDistance(view: AmbienceView, bounds: AmbienceBounds): number {
  return Math.hypot(
    Math.max(0, bounds.left - view.right, view.left - bounds.right),
    Math.max(0, bounds.top - view.bottom, view.top - bounds.bottom),
  );
}

const fountain = SUNBEAM_VILLAGE_LAYOUT.fountain;
const FOUNTAIN_BOUNDS = pointBounds(
  fountain.x,
  fountain.y,
  fountain.collisionWidth / 2,
  fountain.collisionHeight / 2,
);
const hearth = COTTAGE_INTERIOR_MAP.furnitureLayout.fireplace;
const HEARTH_BOUNDS = pointBounds(hearth.x, hearth.y, hearth.width / 2, hearth.height / 2);

// The current watercourse is a linked ribbon. Conservative per-segment
// bounds follow canonical geometry instead of a single huge river rectangle.
const CASCADE_BOUNDS: readonly AmbienceBounds[] = [
  pointBounds(CRYSTAL_BROOK_UPSTREAM_CASCADE.x, CRYSTAL_BROOK_UPSTREAM_CASCADE.y, 80, 96),
  ...CRYSTAL_BROOK_WATERCOURSE.slice(1).map((next, i) => {
    const previous = CRYSTAL_BROOK_WATERCOURSE[i];
    const half = Math.max(previous.outerWidth, next.outerWidth) / 2;
    return {
      left: Math.min(previous.x, next.x) - half,
      right: Math.max(previous.x, next.x) + half,
      top: Math.min(previous.y, next.y) - half,
      bottom: Math.max(previous.y, next.y) + half,
    };
  }),
];

function boundsAudibility(
  player: AmbiencePoint,
  view: AmbienceView,
  bounds: readonly AmbienceBounds[],
  reach = Math.max(260, Math.min(780, (view.right - view.left) * 0.54)),
): number {
  let gain = 0;
  for (const source of bounds) {
    const nearby = 1 - smoothstep(pointDistance(player, source) / reach);
    const visible = 1 - smoothstep(viewDistance(view, source) / 120);
    gain = Math.max(gain, nearby * visible);
  }
  return gain;
}

/** Natural beds are constant; authored emitters follow the player's actual
 * distance to the canonical world feature and camera visibility. */
export function worldAmbienceAudibility(
  source: AmbienceSource,
  player: AmbiencePoint | null,
  view: AmbienceView,
): number {
  if (source === 'constant') return 1;
  if (
    !player ||
    ![player.x, player.y, view.left, view.right, view.top, view.bottom].every(Number.isFinite) ||
    view.right <= view.left ||
    view.bottom <= view.top
  )
    return 0;
  switch (source) {
    case 'glade-stream':
      return moonflowerStreamAudibility(player.x, view.left, view.right);
    case 'fountain':
      return boundsAudibility(player, view, [FOUNTAIN_BOUNDS]);
    case 'cottage-hearth':
      // An enclosed room carries a softer tail farther than an outdoor
      // emitter. The canonical fireplace remains the loudest point and
      // the same offscreen fade still applies.
      return boundsAudibility(
        player,
        view,
        [HEARTH_BOUNDS],
        Math.max(420, Math.min(940, (view.right - view.left) * 0.78)),
      );
    case 'cascade':
      return boundsAudibility(player, view, CASCADE_BOUNDS);
    case 'surf': {
      // The shoreline runs across the world at waterY; on the pier the
      // surrounding sea remains audible naturally, even beyond the beach.
      const reach = Math.max(260, Math.min(780, (view.bottom - view.top) * 0.85));
      const distance = Math.max(0, BEACH_COAST.waterY - player.y);
      const invisible = Math.max(0, BEACH_COAST.waterY - view.bottom);
      return (1 - smoothstep(distance / reach)) * (1 - smoothstep(invisible / 120));
    }
  }
}

/** Bound all authored layer gains to the existing ambience master ceiling.
 * A first-priority spatial source gets its original gain; later constant
 * beds receive the remaining headroom rather than attenuating that source. */
export function allocateAmbienceMix(
  layers: readonly AmbienceLayer[],
  gains: Partial<Record<AmbienceAssetId, number>>,
  master: number,
): readonly { path: string; volume: number }[] {
  let remaining = 1;
  const mix = [];
  for (const layer of layers.slice(0, MAX_AMBIENCE_LAYERS)) {
    const spatial = layer.source === 'constant' ? 1 : (gains[layer.id] ?? 0);
    const gain = Math.min(remaining, layer.gain * spatial);
    remaining -= gain;
    mix.push({ path: layer.path, volume: master * gain });
  }
  return mix;
}

/** Join the end and start of decoded PCM with an equal-power overlap.
 * The sample after the join is the next original sample, so native buffer
 * looping has neither a decoder restart nor a discontinuous cut. */
export function createSeamlessAmbienceBuffer(
  context: BaseAudioContext,
  input: AudioBuffer,
): AudioBuffer {
  const overlap = Math.min(Math.floor(input.sampleRate * 0.25), Math.floor(input.length / 4));
  if (overlap < 2) return input;
  const length = input.length - overlap;
  const result = context.createBuffer(input.numberOfChannels, length, input.sampleRate);
  const blendStart = length - overlap;
  for (let channel = 0; channel < input.numberOfChannels; channel++) {
    const original = input.getChannelData(channel);
    const output = result.getChannelData(channel);
    output.set(original.subarray(overlap, blendStart + overlap), 0);
    for (let i = 0; i < overlap; i++) {
      const phase = ((i / (overlap - 1)) * Math.PI) / 2;
      output[blendStart + i] = Math.max(
        -1,
        Math.min(
          1,
          original[input.length - overlap + i] * Math.cos(phase) + original[i] * Math.sin(phase),
        ),
      );
    }
  }
  return result;
}

/** LRU decoded buffer cache shared by both layers. Concurrent requests for
 * the same clip share a promise; only four settled buffers are retained. */
export class AmbienceBufferCache {
  private readonly entries = new Map<string, { promise: Promise<AudioBuffer>; ready: boolean }>();
  public constructor(private readonly capacity = 4) {}

  public load(context: AudioContext, path: string): Promise<AudioBuffer> {
    const existing = this.entries.get(path);
    if (existing) {
      this.entries.delete(path);
      this.entries.set(path, existing);
      return existing.promise;
    }
    const entry = {
      ready: false,
      promise: fetch(path)
        .then((response) => {
          if (!response.ok) throw new Error('Unable to load environment audio');
          return response.arrayBuffer();
        })
        .then((bytes) => context.decodeAudioData(bytes))
        .then((decoded) => {
          const buffer = createSeamlessAmbienceBuffer(context, decoded);
          entry.ready = true;
          this.trim();
          return buffer;
        })
        .catch((error: unknown) => {
          if (this.entries.get(path) === entry) this.entries.delete(path);
          throw error;
        }),
    };
    this.entries.set(path, entry);
    return entry.promise;
  }

  private trim(): void {
    const settled = Array.from(this.entries).filter(([, entry]) => entry.ready);
    for (let i = 0; i < settled.length - this.capacity; i++) this.entries.delete(settled[i][0]);
  }
}

/** One authored local environment bed. No network or decoding per frame.
 * Async requests are generation-guarded, and decoded audio is cached once. */
export class SpatialAmbienceLoop {
  private generation = 0;
  private path: string | null = null;
  private source: AudioBufferSourceNode | null = null;
  private gain: GainNode | null = null;
  private target = 0;

  public constructor(private readonly cache = new AmbienceBufferCache()) {}

  public setVolume(value: number): void {
    const target = Math.max(0, Math.min(1, value));
    if (Math.abs(target - this.target) < 0.001) return;
    this.target = target;
    if (this.gain) this.gain.gain.setTargetAtTime(target, this.gain.context.currentTime, 0.12);
  }

  public start(
    context: AudioContext,
    output: AudioNode,
    path: string,
    volume: number,
    onError: () => void,
  ): void {
    this.setVolume(volume);
    if (this.path === path) return;
    this.stop();
    this.path = path;
    this.target = volume;
    const generation = this.generation;
    void this.cache
      .load(context, path)
      .then((buffer) => {
        if (this.generation !== generation || this.path !== path) return;
        const source = context.createBufferSource();
        const gain = context.createGain();
        source.buffer = buffer;
        source.loop = true;
        gain.gain.setValueAtTime(0, context.currentTime);
        source.connect(gain);
        gain.connect(output);
        this.source = source;
        this.gain = gain;
        source.start();
        gain.gain.setTargetAtTime(this.target, context.currentTime, 0.12);
      })
      .catch(() => {
        if (this.generation !== generation) return;
        this.stop();
        onError();
      });
  }

  public stop(): void {
    this.generation++;
    this.path = null;
    if (this.source) {
      try {
        this.source.stop();
      } catch {
        /* already stopped */
      }
      this.source.disconnect();
    }
    this.gain?.disconnect();
    this.source = null;
    this.gain = null;
  }
}

/** A bounded set of unique local loops. A scene transition preserves any
 * shared path but disconnects obsolete sources before adding new ones. */
export class AmbienceMixer {
  private readonly cache = new AmbienceBufferCache();
  private readonly loops = new Map<string, SpatialAmbienceLoop>();

  public sync(
    context: AudioContext,
    output: AudioNode,
    mix: readonly { path: string; volume: number }[],
  ): void {
    const wanted = new Map<string, number>();
    for (const { path, volume } of mix) {
      if (wanted.size >= MAX_AMBIENCE_LAYERS) break;
      if (!wanted.has(path) && /^\/audio\/ambience\/[a-z0-9/-]+\.mp3$/.test(path))
        wanted.set(path, volume);
    }
    for (const [path, loop] of this.loops) {
      if (!wanted.has(path)) {
        loop.stop();
        this.loops.delete(path);
      }
    }
    for (const [path, volume] of wanted) {
      let loop = this.loops.get(path);
      if (!loop) {
        loop = new SpatialAmbienceLoop(this.cache);
        this.loops.set(path, loop);
      }
      // Missing/malformed assets should be silent, never replaced by an
      // unrelated synthetic sound. A later scene visit may retry.
      loop.start(context, output, path, volume, () => {});
    }
  }

  public setVolumes(mix: readonly { path: string; volume: number }[]): void {
    for (const { path, volume } of mix) this.loops.get(path)?.setVolume(volume);
  }

  public stop(): void {
    for (const loop of this.loops.values()) loop.stop();
    this.loops.clear();
  }
}
