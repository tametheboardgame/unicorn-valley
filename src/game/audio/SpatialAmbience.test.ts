import { afterEach, describe, expect, it, vi } from 'vitest';
import { AMBIENCE_ASSETS, type AmbienceLayer } from '../../content/audioBindings';
import {
  allocateAmbienceMix,
  fountainStateGain,
  AmbienceBufferCache,
  AmbienceMixer,
  createSeamlessAmbienceBuffer,
  moonflowerStreamAudibility,
  SpatialAmbienceLoop,
  worldAmbienceAudibility,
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

  it('raises the same distance-faded fountain layer when repaired', () => {
    expect(fountainStateGain(false)).toBeGreaterThan(0);
    expect(fountainStateGain(true)).toBe(1);
    expect(fountainStateGain(true)).toBeGreaterThan(fountainStateGain(false));
  });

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

  it('samples canonical fountain, river, hearth and shore geometry with a nonzero constant bed', () => {
    const view = (x: number, y: number) => ({
      left: x - 500,
      right: x + 500,
      top: y - 360,
      bottom: y + 360,
    });
    expect(worldAmbienceAudibility('constant', null, view(0, 0))).toBe(1);
    expect(
      worldAmbienceAudibility('fountain', { x: 1300, y: 1060 }, view(1300, 1060)),
    ).toBeGreaterThan(0.8);
    expect(worldAmbienceAudibility('fountain', { x: 300, y: 300 }, view(300, 300))).toBe(0);
    expect(worldAmbienceAudibility('cascade', { x: 3320, y: 790 }, view(3320, 790))).toBe(1);
    expect(worldAmbienceAudibility('cascade', { x: 120, y: 920 }, view(120, 920))).toBe(1);
    expect(worldAmbienceAudibility('cascade', { x: 2000, y: 100 }, view(2000, 100))).toBeLessThan(
      0.3,
    );
    expect(worldAmbienceAudibility('cascade', { x: 3320, y: 100 }, view(3320, 100))).toBe(0);
    expect(
      worldAmbienceAudibility('cottage-hearth', { x: 270, y: 450 }, view(270, 450)),
    ).toBeGreaterThan(0.9);
    expect(worldAmbienceAudibility('cottage-hearth', { x: 1100, y: 800 }, view(1100, 800))).toBe(0);
    const entryView = { left: 100, right: 1380, top: 380, bottom: 1100 };
    const entryGain = worldAmbienceAudibility('cottage-hearth', { x: 750, y: 945 }, entryView);
    expect(entryGain).toBeGreaterThan(0.2);
    expect(entryGain).toBeLessThan(0.5);
    expect(worldAmbienceAudibility('surf', { x: 1180, y: 2190 }, view(1180, 2190))).toBe(1);
    expect(worldAmbienceAudibility('surf', { x: 1580, y: 670 }, view(1580, 670))).toBe(0);
    expect(worldAmbienceAudibility('fountain', null, view(0, 0))).toBe(0);
    expect(worldAmbienceAudibility('surf', { x: 0, y: NaN }, view(0, 0))).toBe(0);
  });

  it('keeps the approved stream gain while allocating remaining headroom to a constant bed', () => {
    const layers: readonly AmbienceLayer[] = [
      {
        id: AMBIENCE_ASSETS.stream,
        path: '/audio/ambience/glade/stream.mp3',
        source: 'glade-stream',
        gain: 1,
      },
      {
        id: AMBIENCE_ASSETS.meadow,
        path: '/audio/ambience/world/meadow.mp3',
        source: 'constant',
        gain: 0.26,
      },
    ];
    const master = 0.3;
    const volumes = (stream?: number) =>
      allocateAmbienceMix(
        layers,
        stream === undefined ? {} : { [AMBIENCE_ASSETS.stream]: stream },
        master,
      ).map(({ volume }) => volume);
    expect(volumes()).toEqual([0, 0.078]);
    expect(volumes(1)).toEqual([master, 0]);
    expect(volumes(0.5)[0]).toBeCloseTo(0.15);
    expect(volumes(0.5)[1]).toBeCloseTo(0.078);
    expect(volumes(0.9).reduce((a, b) => a + b, 0)).toBeCloseTo(master);
    expect(
      allocateAmbienceMix(layers, { [AMBIENCE_ASSETS.stream]: 1 }, 0).every(
        ({ volume }) => volume === 0,
      ),
    ).toBe(true);
  });

  it('retains only two unique live layers, preserves a shared path on scene sync and reuses decoded buffers', async () => {
    const { context, sources, gains } = audioContext();
    const fetcher = vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }));
    vi.stubGlobal('fetch', fetcher);
    const mixer = new AmbienceMixer();
    const mix = (path: string, volume: number) => ({
      path: `/audio/ambience/world/${path}.mp3`,
      volume,
    });
    const meadow = mix('meadow', 0.12);
    const fountain = mix('fountain', 0.25);
    const hearth = mix('hearth', 0.1);
    mixer.sync(context, {} as AudioNode, [meadow, meadow, fountain, hearth]);
    await vi.waitFor(() => expect(sources).toHaveLength(2));
    expect(fetcher).toHaveBeenCalledTimes(2);
    mixer.setVolumes([mix('meadow', 0.04), mix('fountain', 0.2)]);
    expect(gains[0].gain.setTargetAtTime).toHaveBeenLastCalledWith(0.04, 10, 0.12);
    mixer.sync(context, {} as AudioNode, [meadow, hearth]);
    await vi.waitFor(() => expect(sources).toHaveLength(3));
    expect(sources[0].stop).not.toHaveBeenCalled();
    expect(sources[1].stop).toHaveBeenCalledOnce();
    expect(sources[2].stop).not.toHaveBeenCalled();
    mixer.stop();
    expect(sources[0].stop).toHaveBeenCalledOnce();
    expect(sources[2].stop).toHaveBeenCalledOnce();
    mixer.sync(context, {} as AudioNode, [meadow]);
    await vi.waitFor(() => expect(sources).toHaveLength(4));
    expect(fetcher).toHaveBeenCalledTimes(3);
    mixer.stop();
  });

  it('shares concurrent buffer requests and resists a failed or stale layer', async () => {
    const { context, sources } = audioContext();
    const fetcher = vi.fn(async () => ({ ok: false, arrayBuffer: async () => new ArrayBuffer(8) }));
    vi.stubGlobal('fetch', fetcher);
    const cache = new AmbienceBufferCache();
    const path = '/audio/ambience/world/fountain.mp3';
    const first = cache.load(context, path);
    const second = cache.load(context, path);
    expect(first).toBe(second);
    await expect(first).rejects.toThrow();
    expect(fetcher).toHaveBeenCalledOnce();
    const mixer = new AmbienceMixer();
    mixer.sync(context, {} as AudioNode, [{ path, volume: 0.2 }]);
    await vi.waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2));
    await Promise.resolve();
    expect(sources).toHaveLength(0);
    mixer.stop();
    expect(context.decodeAudioData).not.toHaveBeenCalled();
  });
});
