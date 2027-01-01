import { MOONFLOWER_STREAM_FISHING_HOOK } from '../atmosphere/MoonflowerStreamLifeModel';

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

/** One authored local environment bed. No network or decoding per frame.
 * Async requests are generation-guarded, and decoded audio is cached once. */
export class SpatialAmbienceLoop {
  private generation = 0;
  private path: string | null = null;
  private cached: { path: string; buffer: AudioBuffer } | null = null;
  private source: AudioBufferSourceNode | null = null;
  private gain: GainNode | null = null;
  private target = 0;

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
    void this.load(context, path)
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

  private async load(context: AudioContext, path: string): Promise<AudioBuffer> {
    if (this.cached?.path === path) return this.cached.buffer;
    const response = await fetch(path);
    if (!response.ok) throw new Error('Unable to load environment audio');
    const decoded = await context.decodeAudioData(await response.arrayBuffer());
    const buffer = createSeamlessAmbienceBuffer(context, decoded);
    this.cached = { path, buffer };
    return buffer;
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
