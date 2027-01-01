import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createSeamlessAmbienceBuffer,
  moonflowerStreamAudibility,
  SpatialAmbienceLoop,
} from './SpatialAmbience';

function buffer(channels: number, length: number, sampleRate: number): AudioBuffer {
  const data = Array.from({ length: channels }, () => new Float32Array(length));
  return {
    numberOfChannels: channels,
    length,
    sampleRate,
    getChannelData: (i: number) => data[i],
  } as AudioBuffer;
}

function audioContext() {
  const decoded = buffer(2, 500, 100);
  const sources: Array<{
    loop: boolean;
    buffer?: AudioBuffer;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    connect: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
  }> = [];
  const gains: Array<{
    gain: { setValueAtTime: ReturnType<typeof vi.fn>; setTargetAtTime: ReturnType<typeof vi.fn> };
    context: { currentTime: number };
    connect: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
  }> = [];
  const context = {
    currentTime: 10,
    createBuffer: vi.fn(buffer),
    decodeAudioData: vi.fn(async () => decoded),
    createBufferSource: vi.fn(() => {
      const source = {
        loop: false,
        start: vi.fn(),
        stop: vi.fn(),
        connect: vi.fn(),
        disconnect: vi.fn(),
      };
      sources.push(source);
      return source;
    }),
    createGain: vi.fn(() => {
      const gain = {
        gain: { setValueAtTime: vi.fn(), setTargetAtTime: vi.fn() },
        context: { currentTime: 10 },
        connect: vi.fn(),
        disconnect: vi.fn(),
      };
      gains.push(gain);
      return gain;
    }),
  };
  return { context: context as unknown as AudioContext, sources, gains };
}

describe('spatial stream ambience', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is strongest beside either bank, soft near the edge, and fades away off-screen', () => {
    expect(moonflowerStreamAudibility(1400, 760, 2040)).toBe(1);
    expect(moonflowerStreamAudibility(1250, 610, 1890)).toBeGreaterThan(0.95);
    expect(moonflowerStreamAudibility(1550, 910, 2190)).toBeCloseTo(
      moonflowerStreamAudibility(1250, 610, 1890),
    );
    expect(moonflowerStreamAudibility(900, 260, 1540)).toBeLessThan(0.7);
    expect(moonflowerStreamAudibility(690, 50, 1330)).toBeLessThan(0.1);
    expect(moonflowerStreamAudibility(460, 0, 1100)).toBe(0);
    expect(moonflowerStreamAudibility(2470, 1830, 2800)).toBe(0);
    expect(moonflowerStreamAudibility(1100, 950, 1250)).toBeLessThan(0.2);
    expect(moonflowerStreamAudibility(NaN, 0, 1280)).toBe(0);
  });

  it('crossfades each decoded channel so the loop seam joins adjacent input samples', () => {
    const { context } = audioContext();
    const source = buffer(2, 500, 100);
    for (let channel = 0; channel < 2; channel++) {
      const a = source.getChannelData(channel);
      for (let i = 0; i < a.length; i++) a[i] = (i / a.length) * (channel === 0 ? 0.4 : -0.4);
    }
    const loop = createSeamlessAmbienceBuffer(context, source);
    expect(loop.length).toBe(475);
    for (let channel = 0; channel < 2; channel++) {
      const out = loop.getChannelData(channel);
      const raw = source.getChannelData(channel);
      expect(out[0]).toBeCloseTo(raw[25]);
      expect(out[out.length - 1]).toBeCloseTo(raw[24]);
      expect(Math.abs(out[0] - out[out.length - 1])).toBeLessThan(0.002);
      expect(Math.abs(out[449] - out[450])).toBeLessThan(0.002);
    }
  });

  it('uses one native looping buffer, smooths gain and stops on scene exit; reuses decoded asset', async () => {
    const { context, sources, gains } = audioContext();
    const fetcher = vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }));
    vi.stubGlobal('fetch', fetcher);
    const loop = new SpatialAmbienceLoop();
    const path = '/audio/ambience/glade/stream.mp3';
    const error = vi.fn();
    loop.start(context, {} as AudioNode, path, 0, error);
    loop.setVolume(0.3);
    await vi.waitFor(() => expect(sources).toHaveLength(1));
    expect(sources[0].loop).toBe(true);
    expect(sources[0].buffer?.length).toBe(475);
    expect(sources[0].start).toHaveBeenCalledTimes(1);
    expect(gains[0].gain.setTargetAtTime).toHaveBeenLastCalledWith(0.3, 10, 0.12);
    loop.setVolume(0.01);
    expect(gains[0].gain.setTargetAtTime).toHaveBeenLastCalledWith(0.01, 10, 0.12);
    loop.start(context, {} as AudioNode, path, 0.01, error);
    expect(sources).toHaveLength(1);
    loop.stop();
    expect(sources[0].stop).toHaveBeenCalledOnce();
    expect(gains[0].disconnect).toHaveBeenCalledOnce();
    loop.start(context, {} as AudioNode, path, 0.2, error);
    await vi.waitFor(() => expect(sources).toHaveLength(2));
    expect(fetcher).toHaveBeenCalledOnce();
    expect(error).not.toHaveBeenCalled();
    loop.stop();
  });

  it('does not allow a late decode to start a loop after scene exit', async () => {
    const { context, sources } = audioContext();
    let resolveRequest: (response: unknown) => void = () => {};
    vi.stubGlobal(
      'fetch',
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
    );
    const loop = new SpatialAmbienceLoop();
    const error = vi.fn();
    loop.start(context, {} as AudioNode, '/audio/ambience/glade/stream.mp3', 0.5, error);
    loop.stop();
    resolveRequest({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) });
    await vi.waitFor(() => expect(context.decodeAudioData).toHaveBeenCalled());
    await Promise.resolve();
    expect(sources).toHaveLength(0);
    expect(error).not.toHaveBeenCalled();
  });
});
