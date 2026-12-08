import { describe, expect, it } from 'vitest';
import { BEACH_COAST, BEACH_STATION } from '../world/StarlightBeachMap';
import {
  R6_AMBIENT_RESIDENT_PLACEMENTS,
  R6_AMBIENT_SAFETY_PROFILES,
  R6_SMALL_WORLD_INTERACTIONS,
  R6_SUPPORTING_RESIDENTS,
} from './R6SupportingResidentContent';

describe('Starlight Beach population contract', () => {
  it('retains Coral and Skipper and adds transport staff, children and a visitor', () => {
    const beachPlacements = R6_AMBIENT_RESIDENT_PLACEMENTS.filter(
      ({ sceneKey }) => sceneKey === 'StarlightBeachScene',
    );

    expect(beachPlacements.map(({ residentId }) => residentId)).toEqual([
      'resident:coral',
      'resident:skipper',
      'resident:marina',
      'resident:copper',
      'resident:sandy',
      'resident:splash',
      'resident:sundae',
      'resident:seaglass',
    ]);
    expect(beachPlacements.every(({ interactionRadius }) => interactionRadius >= 120)).toBe(true);
  });

  it('keeps transport staff on their own premises and children on dry sand at child scale', () => {
    const marina = R6_AMBIENT_RESIDENT_PLACEMENTS.find(
      ({ residentId }) => residentId === 'resident:marina',
    );
    const copper = R6_AMBIENT_RESIDENT_PLACEMENTS.find(
      ({ residentId }) => residentId === 'resident:copper',
    );
    expect(
      marina?.waypoints.every(
        ({ x, y }) =>
          x > BEACH_COAST.deckLeft &&
          x < BEACH_COAST.deckRight &&
          y > BEACH_COAST.deckJoin &&
          y < BEACH_COAST.deckEnd,
      ),
    ).toBe(true);
    expect(
      copper?.waypoints.every(
        ({ x, y }) =>
          x > BEACH_STATION.left &&
          x < BEACH_STATION.doorLeft &&
          y > BEACH_STATION.back &&
          y < BEACH_STATION.platformFront,
      ),
    ).toBe(true);

    for (const id of ['resident:sandy', 'resident:splash', 'resident:sundae']) {
      const placement = R6_AMBIENT_RESIDENT_PLACEMENTS.find(({ residentId }) => residentId === id);
      expect(placement).toMatchObject({ presentationScale: 0.56 });
      expect(placement?.waypoints.every(({ y }) => y < BEACH_COAST.deckStart)).toBe(true);
    }

    for (const id of ['resident:marina', 'resident:copper']) {
      const staff = R6_SUPPORTING_RESIDENTS.find(({ id: residentId }) => residentId === id);
      expect(staff?.talk.lines[0]).toMatch(/not ready|No trains are running/);
    }
  });

  it('ships several immediate Beach interactions without pulling WP10 quests forward', () => {
    const beachInteractions = R6_SMALL_WORLD_INTERACTIONS.filter(
      ({ sceneKey }) => sceneKey === 'StarlightBeachScene',
    );

    expect(beachInteractions).toHaveLength(4);
    expect(beachInteractions.map(({ kind }) => kind)).toEqual(
      expect.arrayContaining(['inspect', 'ring', 'play', 'sit']),
    );
  });

  it('registers Beach collision and transition safety for autonomous residents', () => {
    const beachProfile = R6_AMBIENT_SAFETY_PROFILES.find(
      ({ sceneKey }) => sceneKey === 'StarlightBeachScene',
    );

    expect(beachProfile).toBeDefined();
    expect(beachProfile?.forbiddenPoints?.map(({ id }) => id)).toContain(
      'transition:whispering-woods',
    );
  });
});
