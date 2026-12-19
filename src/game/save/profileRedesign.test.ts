import { describe, expect, it } from 'vitest';
import { DEFAULT_UNICORN_APPEARANCE } from '../player/UnicornAppearance';
import { createDefaultSave } from './createDefaultSave';
import { applySalonStyle, createUnicornProfile, hasNamedUnicorn } from './profileRedesign';

describe('unicorn creation and salon changes', () => {
  it('sets the initial name and appearance while preserving the adventure', () => {
    const save = createDefaultSave('2026-08-27T08:00:00.000Z');
    save.profile.currentLocationId = 'location:moonflower-cottage-interior';
    save.profile.unlockedAbilityIds = ['ability:rainbow-jump'];
    save.inventory.itemQuantities['currency:shimmer'] = 42;
    save.inventory.ownedCosmeticIds.push('item:star-hairclip');
    save.relationships.byCharacterId.willow = {
      friendshipPoints: 18,
      flags: ['shared-picnic'],
    };
    save.quests.byQuestId['quest:test'] = {
      status: 'active',
      currentStepId: 'step:2',
      completedAt: null,
    };
    save.world.discoveredZoneIds.push('crystal-brook');
    save.home.ownedFurnitureIds.push('furniture:moon-lamp');
    save.activities.miniGameRecords['activity:test'] = 12;
    save.collections.discoveryIds.push('discovery:test');

    const beforeAdventure = {
      inventory: structuredClone(save.inventory),
      relationships: structuredClone(save.relationships),
      quests: structuredClone(save.quests),
      world: structuredClone(save.world),
      home: structuredClone(save.home),
      activities: structuredClone(save.activities),
      collections: structuredClone(save.collections),
      currentLocationId: save.profile.currentLocationId,
      unlockedAbilityIds: [...save.profile.unlockedAbilityIds],
      createdAt: save.createdAt,
    };

    const redesigned = createUnicornProfile(save, ' Moonlight  Star ', {
      ...DEFAULT_UNICORN_APPEARANCE,
      bodyColour: 'mint',
      maneColour: 'aqua',
      accessory: 'bow',
    });

    expect(redesigned.profile.name).toBe('Moonlight Star');
    expect(redesigned.profile.appearance).toMatchObject({
      bodyColour: 'mint',
      maneColour: 'aqua',
      accessory: 'bow',
    });
    expect({
      inventory: redesigned.inventory,
      relationships: redesigned.relationships,
      quests: redesigned.quests,
      world: redesigned.world,
      home: redesigned.home,
      activities: redesigned.activities,
      collections: redesigned.collections,
      currentLocationId: redesigned.profile.currentLocationId,
      unlockedAbilityIds: redesigned.profile.unlockedAbilityIds,
      createdAt: redesigned.createdAt,
    }).toEqual(beforeAdventure);
  });

  it('locks the first marking and colour even when no marking was chosen', () => {
    const fresh = createDefaultSave();
    const named = createUnicornProfile(fresh, 'Nova', {
      ...DEFAULT_UNICORN_APPEARANCE,
      marking: 'none',
      markingColour: '#000000',
    });
    const edited = createUnicornProfile(named, 'Sky', {
      ...DEFAULT_UNICORN_APPEARANCE,
      marking: 'heart',
      markingColour: '#ffffff',
    });
    expect(edited).toBe(named);
    expect(edited.profile.name).toBe('Nova');
    expect(edited.profile.appearance.marking).toBe('none');
    expect(edited.profile.appearance.markingColour).toBe('#000000');
  });

  it('restricts the salon to hair and keeps the exact legacy identity and purchases', () => {
    const original = createDefaultSave();
    const candidate = {
      ...DEFAULT_UNICORN_APPEARANCE,
      bodyColour: 'pink',
      eyeColour: 'rose',
      marking: 'none',
      markingColour: '#ffcc00',
      accessory: 'glasses',
      hornStyle: 'star',
      maneStyle: 'braid',
      maneColour: '#000000',
      tailStyle: 'plume',
      tailColour: '#bb44aa',
    } as const;
    expect(applySalonStyle(original, candidate)).toBe(original);
    original.profile.name = 'Sky';
    original.profile.appearance = {
      bodyColour: 'mint',
      eyeColour: '#11AAFF',
      hornStyle: 'classic',
      hornWork: '123',
      marking: 'heart',
      markingColour: '#AC78FF',
      accessory: 'ribbon',
      shopAccessoryItemId: 'item:starlight-shell-ribbon',
      creatorAccessories: 'bell',
    };
    const after = applySalonStyle(original, candidate);
    expect(after.profile).toEqual({
      ...original.profile,
      appearance: {
        ...original.profile.appearance,
        maneStyle: 'braid',
        maneColour: '#000000',
        tailStyle: 'plume',
        tailColour: '#bb44aa',
      },
    });
    expect(applySalonStyle(after, candidate)).toBe(after);
    expect(applySalonStyle(original, { ...DEFAULT_UNICORN_APPEARANCE, marking: 'moon' })).toBe(
      original,
    );
  });

  it('uses the same named-profile predicate as the title menu', () => {
    const fresh = createDefaultSave('2026-08-27T08:00:00.000Z');
    expect(hasNamedUnicorn(fresh)).toBe(false);

    fresh.profile.name = 'Starlight';
    expect(hasNamedUnicorn(fresh)).toBe(true);

    fresh.profile.name = '   ';
    expect(hasNamedUnicorn(fresh)).toBe(true);
  });
});
