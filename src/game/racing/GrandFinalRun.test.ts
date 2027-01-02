import { describe, expect, it } from 'vitest';
import { grandFinalDiagnosticRun } from '../testing/GrandFinalPreview';
import { GRAND_PRIX_LENGTH, kartOpponentSteering } from './GrandFinalKart';
import {
  canGrandFinalCrestJump,
  createGrandFinalRun,
  GRAND_FINAL_LAND,
  GRAND_FINAL_LAND_LENGTH,
  GRAND_FINAL_LENGTH,
  GRAND_FINAL_STEP,
  GRAND_FINAL_SURF,
  getGrandFinalStandings,
  grandFinalPlayerSoundCues,
  grandFinalProgress,
  NEUTRAL_GRAND_FINAL_INPUT,
  settleGrandFinalAtFinish,
  stepGrandFinal,
} from './GrandFinalRun';
import {
  blendRaceColour,
  grandFinalLandPace,
  grandFinalThemeBlend,
  LAND_DUCK_GATES,
  sampleGrandFinalLand,
} from './GrandFinalTerrain';
import { createRaceRunState } from './RaceRun';
import { surfRaceMovement } from './SurfRacePhysics';
import { sampleSurfSurface } from './SurfWave';

/** Equal-start surf fixtures at different phases of the continuously rolling waves. */
function simulateSurf(startSeconds: number, crestStrategy: boolean) {
  const base = createGrandFinalRun();
  const profile = GRAND_FINAL_SURF.surfTerrain;
  if (!profile) throw new Error('Missing finale surf terrain');
  const surface = sampleSurfSurface(profile, 0, startSeconds);
  let run = {
    ...base,
    elapsedSeconds: startSeconds,
    racers: base.racers.map((racer) => {
      const race = createRaceRunState(GRAND_FINAL_SURF);
      if (!race.surf) throw new Error('Missing surf motion');
      const surf = { ...race.surf, elapsedSeconds: startSeconds, height: surface.height };
      return {
        ...racer,
        discipline: 'surf' as const,
        run: { ...race, surf, movement: surfRaceMovement(surf) },
        splitSeconds: [startSeconds],
      };
    }),
  } as ReturnType<typeof createGrandFinalRun>;
  for (let i = 0; i < 95 * 60; i++) {
    if (run.racers.every((racer) => racer.splitSeconds.length === 2)) break;
    const surf = run.racers[0].run.surf;
    run = stepGrandFinal(run, {
      ...NEUTRAL_GRAND_FINAL_INPUT,
      throttle: 1,
      jump: Boolean(
        crestStrategy &&
          run.racers[0].discipline === 'surf' &&
          surf &&
          canGrandFinalCrestJump(surf),
      ),
    });
  }
  return run.racers;
}

describe('Grand Final surf balance', () => {
  it.each([0, 62])(
    'rewards skilled crest jumps without requiring tricks, wave phase %s',
    (startSeconds) => {
      const casual = simulateSurf(startSeconds, false);
      const skilled = simulateSurf(startSeconds, true);
      const breeze = skilled.find(({ id }) => id === 'racer:breeze');
      const casualBreeze = casual.find(({ id }) => id === 'racer:breeze');
      expect(breeze?.splitSeconds).toHaveLength(2);
      expect(skilled[0].splitSeconds).toHaveLength(2);
      expect(casual[0].splitSeconds[1]).toBeGreaterThan(casualBreeze?.splitSeconds[1] ?? Infinity);
      expect(skilled[0].splitSeconds[1]).toBeLessThan(breeze?.splitSeconds[1] ?? 0);
      expect(skilled[0].surfCrestLandings).toBeGreaterThan(10);
      expect(skilled[0].run.surf?.trickCount).toBe(0);
      expect(breeze?.run.surf?.trickCount).toBeGreaterThan(0);
      expect(breeze?.run.surf?.trickCount).toBeLessThanOrEqual(18);
    },
  );
});

describe('Continuous Grand Final', () => {
  it('lets rivals enter the next discipline independently while the player waits', () => {
    let run = createGrandFinalRun();
    for (let i = 0; i < 100 * 60; i++) {
      run = stepGrandFinal(run, NEUTRAL_GRAND_FINAL_INPUT);
    }
    expect(run.racers[0].discipline).toBe('gallop');
    expect(run.racers[0].run.movement.progress).toBe(0);
    expect(run.racers.slice(1).some((racer) => racer.discipline === 'surf')).toBe(true);
    expect(getGrandFinalStandings(run).at(-1)?.racer.id).toBe('player');
  });

  it('carries actual progress and ordered splits from land to surf to kart', () => {
    let run = createGrandFinalRun();
    const stageHistory = new Set<string>();
    let lastProgress = 0;
    for (let i = 0; i < 300 * 60; i++) {
      const player = run.racers[0];
      stageHistory.add(player.discipline);
      if (player.finishTimeSeconds !== null) break;
      const obstacle = GRAND_FINAL_LAND.obstacles.find(
        ({ progress }) => progress > player.run.movement.progress,
      );
      const jump = Boolean(
        player.discipline === 'gallop' &&
          obstacle &&
          obstacle.progress - player.run.movement.progress < 125 &&
          player.run.movement.grounded,
      );
      run = stepGrandFinal(run, {
        throttle: 1,
        jump,
        trick: Boolean(player.run.surf && !player.run.surf.grounded),
        steer: kartOpponentSteering(player.kart, 0),
      });
      const progress = grandFinalProgress(run.racers[0]);
      expect(progress).toBeGreaterThanOrEqual(lastProgress);
      lastProgress = progress;
    }
    const player = run.racers[0];
    expect([...stageHistory]).toEqual(['gallop', 'surf', 'kart']);
    expect(grandFinalProgress(player)).toBe(GRAND_FINAL_LENGTH);
    expect(player.splitSeconds).toHaveLength(2);
    expect(player.splitSeconds[0]).toBeGreaterThan(GRAND_FINAL_LAND_LENGTH / 500);
    expect(player.splitSeconds[1]).toBeGreaterThan(player.splitSeconds[0]);
    expect(player.finishTimeSeconds).toBeGreaterThan(player.splitSeconds[1]);
    expect(player.finishTimeSeconds).toBeLessThan(300);
    expect(run.elapsedSeconds).toBeCloseTo(
      (run.elapsedSeconds / GRAND_FINAL_STEP) * GRAND_FINAL_STEP,
    );
  });

  it('blends regional palettes continuously across both gallop boundaries', () => {
    const colours = [0x8cbd94, 0x9cadd5, 0x6c9b7e];
    const colourAt = (progress: number) => {
      const { from, to, mix } = grandFinalThemeBlend(progress, 9000, 3);
      return blendRaceColour(colours[from], colours[to], mix);
    };
    expect(colourAt(0)).toBe(colours[0]);
    expect(colourAt(27000)).toBe(colours[2]);
    expect(colourAt(9000)).not.toBe(colours[0]);
    expect(colourAt(9000)).not.toBe(colours[1]);
    for (const boundary of [9000, 18000]) {
      const before = colourAt(boundary - 1);
      const after = colourAt(boundary + 1);
      for (const shift of [0, 8, 16]) {
        expect(Math.abs(((before >> shift) & 255) - ((after >> shift) & 255))).toBeLessThanOrEqual(
          1,
        );
      }
    }
  });

  it('changes hill height and pace, with a smooth flat approach at the transitions', () => {
    expect(sampleGrandFinalLand(1800).height).toBeGreaterThan(50);
    expect(sampleGrandFinalLand(4900).height).toBeLessThan(0);
    expect(grandFinalLandPace(1100)).toBeLessThan(1);
    expect(grandFinalLandPace(2600)).toBeGreaterThan(1);
    expect(sampleGrandFinalLand(GRAND_FINAL_LAND_LENGTH)).toEqual({ height: 0, slope: 0 });
  });

  it('slows a racer who runs into a duck gate but not one who holds duck', () => {
    const gate = LAND_DUCK_GATES[0];
    const run = createGrandFinalRun();
    const player = run.racers[0];
    const near = {
      ...run,
      racers: [
        {
          ...player,
          run: {
            ...player.run,
            movement: { ...player.run.movement, progress: gate.progress - gate.width / 2 - 1 },
          },
        },
        ...run.racers.slice(1),
      ],
    };
    const hit = stepGrandFinal(near, { ...NEUTRAL_GRAND_FINAL_INPUT, throttle: 1 });
    const duck = stepGrandFinal(near, { ...NEUTRAL_GRAND_FINAL_INPUT, throttle: 1, duck: true });
    expect(hit.racers[0].hitDuckGates).toContain(gate.id);
    expect(hit.racers[0].run.slowdownRemaining).toBeGreaterThan(0);
    expect(duck.racers[0].hitDuckGates).not.toContain(gate.id);
    expect(duck.racers[0].ducking).toBe(true);
  });

  it('varies waves continuously using the same profile and derivative', () => {
    const profile = GRAND_FINAL_SURF.surfTerrain;
    if (!profile) throw new Error('Missing finale waves');
    const x = 2300;
    const left = sampleSurfSurface(profile, x - 0.01, 0);
    const right = sampleSurfSurface(profile, x + 0.01, 0);
    expect((right.height - left.height) / 0.02).toBeCloseTo(
      sampleSurfSurface(profile, x, 0).slope,
      3,
    );
    expect(profile.variation).toBeGreaterThan(0);
  });

  it('settles the remaining field immediately without changing the actual player finish', () => {
    const start = createGrandFinalRun('You', 0xbc8ad0, true);
    const player = {
      ...start.racers[0],
      kart: { ...start.racers[0].kart, progress: GRAND_PRIX_LENGTH, finished: true },
      finishTimeSeconds: 60,
    };
    const finished = { ...start, elapsedSeconds: 60, racers: [player, ...start.racers.slice(1)] };
    const resolved = settleGrandFinalAtFinish(finished);
    expect(resolved.racers[0]).toBe(player);
    expect(resolved.racers.every((racer) => racer.finishTimeSeconds !== null)).toBe(true);
    expect(getGrandFinalStandings(resolved)[0].racer.id).toBe('player');
    expect(settleGrandFinalAtFinish(start)).toBe(start);
  });

  it('orders finishers by their actual clock and never advances a finished racer', () => {
    let run = createGrandFinalRun('You', 0xd4aaff, true);
    for (let i = 0; i < 120 * 60; i++) {
      run = stepGrandFinal(run, {
        ...NEUTRAL_GRAND_FINAL_INPUT,
        steer: kartOpponentSteering(run.racers[0].kart, 0),
      });
      if (run.racers.every((racer) => racer.finishTimeSeconds !== null)) break;
    }
    const standings = getGrandFinalStandings(run);
    expect(standings.every(({ racer }) => racer.finishTimeSeconds !== null)).toBe(true);
    expect(standings.map(({ place }) => place)).toEqual([1, 2, 3, 4]);
    const times = standings.map(({ racer }) => racer.finishTimeSeconds);
    expect(times).toEqual([...times].sort((a, b) => (a ?? 0) - (b ?? 0)));
    expect(stepGrandFinal(run, NEUTRAL_GRAND_FINAL_INPUT)).toBe(run);
  });
});

describe('Grand Final actual player sound transitions', () => {
  it('fires a jump, obstacle and boost only on the corresponding accepted movement changes', () => {
    const prior = createGrandFinalRun().racers[0];
    const jumped = {
      ...prior,
      run: { ...prior.run, movement: { ...prior.run.movement, grounded: false } },
    };
    expect(grandFinalPlayerSoundCues(prior, jumped)).toEqual(['race-jump']);
    expect(grandFinalPlayerSoundCues(jumped, jumped)).toEqual([]);
    const hit = {
      ...jumped,
      run: {
        ...jumped.run,
        hitObstacleIds: ['obstacle:example'],
        activeBoostZoneId: 'boost:example',
      },
    };
    expect(grandFinalPlayerSoundCues(jumped, hit)).toEqual(['race-impact', 'race-boost']);
    expect(grandFinalPlayerSoundCues(hit, hit)).toEqual([]);
    const duck = { ...prior, hitDuckGates: ['gate:example'] };
    expect(grandFinalPlayerSoundCues(prior, duck)).toEqual(['race-impact']);
  });
  it('plays a surf landing and trick boost once, and a wet kart skid/boost only on new events', () => {
    const prior = createGrandFinalRun().racers[0];
    const water = createRaceRunState(GRAND_FINAL_SURF);
    if (!water.surf) throw new Error('Expected surf state');
    const flying = {
      ...prior,
      discipline: 'surf' as const,
      run: { ...water, surf: { ...water.surf, grounded: false } },
    };
    const landed = {
      ...flying,
      run: { ...water, surf: { ...water.surf, grounded: true, trickCount: 1 } },
    };
    expect(grandFinalPlayerSoundCues(flying, landed)).toEqual(['surf-splash', 'race-boost']);
    expect(grandFinalPlayerSoundCues(landed, landed)).toEqual([]);
    const kart = { ...prior, discipline: 'kart' as const };
    const wet = { ...kart, kart: { ...kart.kart, slippery: true, usedBoosts: [1] } };
    expect(grandFinalPlayerSoundCues(kart, wet)).toEqual(['race-boost', 'kart-skid']);
    expect(grandFinalPlayerSoundCues(wet, wet)).toEqual([]);
    expect(grandFinalPlayerSoundCues(landed, kart)).toEqual([]);
    expect(grandFinalPlayerSoundCues({ ...prior, finishTimeSeconds: 1 }, prior)).toEqual([]);
  });
});

describe('Adventure snack pace in the Grand Final', () => {
  it('speeds only the player gallop, with no change to jump height, NPCs or the kart', () => {
    const base = createGrandFinalRun();
    const controls = { ...NEUTRAL_GRAND_FINAL_INPUT, throttle: 1 };
    const plain = stepGrandFinal(base, controls);
    const boosted = stepGrandFinal(base, { ...controls, snackPaceMultiplier: 1.18 });
    expect(boosted.racers[0].run.movement.progress).toBeCloseTo(
      plain.racers[0].run.movement.progress * 1.18,
    );
    expect(boosted.racers[0].run.movement.jumpOffset).toBe(plain.racers[0].run.movement.jumpOffset);
    const jumping = { ...controls, jump: true };
    expect(stepGrandFinal(base, jumping)).toEqual(
      stepGrandFinal(base, { ...jumping, snackPaceMultiplier: 1.18 }),
    );
    expect(boosted.racers.slice(1)).toEqual(plain.racers.slice(1));
    const kart = {
      ...base,
      racers: base.racers.map((racer) => ({ ...racer, discipline: 'kart' as const })),
    };
    expect(stepGrandFinal(kart, controls)).toEqual(
      stepGrandFinal(kart, { ...controls, snackPaceMultiplier: 1.18 }),
    );
  });
  it('increases actual surf progress without altering NPC steps', () => {
    const base = createGrandFinalRun();
    const surf = {
      ...base,
      racers: base.racers.map((racer) => ({
        ...racer,
        discipline: 'surf' as const,
        run: createRaceRunState(GRAND_FINAL_SURF),
      })),
    };
    const controls = { ...NEUTRAL_GRAND_FINAL_INPUT, throttle: 1 };
    let plain = surf,
      boosted = surf;
    for (let i = 0; i < 60; i++) {
      plain = stepGrandFinal(plain, controls) as typeof surf;
      boosted = stepGrandFinal(boosted, { ...controls, snackPaceMultiplier: 1.18 }) as typeof surf;
    }
    expect(boosted.racers[0].run.movement.progress).toBeGreaterThan(
      plain.racers[0].run.movement.progress,
    );
    expect(boosted.racers.slice(1)).toEqual(plain.racers.slice(1));
  });
});

describe('PT49/50 diagnostic race starts use the actual solver', () => {
  it('normal gallop and kart starts remain unchanged, only compatible explicit fixtures move the start', () => {
    const gallop = createGrandFinalRun();
    const kart = createGrandFinalRun('You', 0xbc8ad0, true);
    expect(grandFinalDiagnosticRun(gallop, undefined)).toBe(gallop);
    expect(grandFinalDiagnosticRun(gallop, 'near-kart-pad')).toBe(gallop);
    expect(grandFinalDiagnosticRun(kart, 'near-surf-changeover')).toBe(kart);
    let near = grandFinalDiagnosticRun(gallop, 'near-surf-changeover');
    expect(near.racers.every((r) => r.discipline === 'gallop')).toBe(true);
    for (let i = 0; i < 60; i++)
      near = stepGrandFinal(near, { ...NEUTRAL_GRAND_FINAL_INPUT, throttle: 1 });
    expect(near.racers.every((r) => r.discipline === 'surf' && r.run.surf)).toBe(true);
    expect(near.racers.every((r) => r.splitSeconds.length === 1)).toBe(true);
    let hit = grandFinalDiagnosticRun(kart, 'near-kart-pad'),
      miss = grandFinalDiagnosticRun(kart, 'near-kart-pad-miss');
    for (let i = 0; i < 120; i++) {
      hit = stepGrandFinal(hit, NEUTRAL_GRAND_FINAL_INPUT);
      miss = stepGrandFinal(miss, NEUTRAL_GRAND_FINAL_INPUT);
    }
    expect(hit.racers[0].kart.usedBoosts).toEqual([0]);
    expect(miss.racers[0].kart.usedBoosts).toEqual([]);
  });
});
