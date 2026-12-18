export const BODY_COLOURS = [
  { id: 'cream', label: 'Cream', value: 0xfff4df },
  { id: 'pink', label: 'Blossom', value: 0xf6b7dc },
  { id: 'lavender', label: 'Lavender', value: 0xd6b9f1 },
  { id: 'mint', label: 'Mint', value: 0xbde5cc },
  { id: 'sky', label: 'Sky', value: 0xb8dcf2 },
  { id: 'peach', label: 'Peach', value: 0xf5c7ad },
  { id: 'buttercup', label: 'Buttercup', value: 0xf4df8f },
  { id: 'pearl', label: 'Pearl', value: 0xe9e8f3 },
  { id: 'black', label: 'Black', value: 0x302b36 },
] as const;

export const EYE_COLOURS = [
  { id: 'violet', label: 'Violet', value: 0x6f4a8e },
  { id: 'blue', label: 'Blue', value: 0x4a78a8 },
  { id: 'green', label: 'Green', value: 0x4f8967 },
  { id: 'amber', label: 'Amber', value: 0x9a713d },
  { id: 'rose', label: 'Rose', value: 0xa95778 },
  { id: 'aqua', label: 'Aqua', value: 0x2f8f96 },
  { id: 'black', label: 'Black', value: 0x302b36 },
] as const;

export const HAIR_COLOURS = [
  { id: 'plum', label: 'Plum', value: 0x9b65b5 },
  { id: 'rose', label: 'Rose', value: 0xe77fa8 },
  { id: 'aqua', label: 'Aqua', value: 0x69c8ca },
  { id: 'gold', label: 'Gold', value: 0xe8b85d },
  { id: 'midnight', label: 'Midnight', value: 0x55486e },
  { id: 'lilac', label: 'Lilac', value: 0xb69ad9 },
  { id: 'coral', label: 'Coral', value: 0xee8d86 },
  { id: 'ice', label: 'Ice', value: 0xaedee7 },
  { id: 'black', label: 'Black', value: 0x302b36 },
] as const;

export const MANE_STYLES = [
  { id: 'soft', label: 'Soft Waves' },
  { id: 'fluffy', label: 'Fluffy' },
  { id: 'swept', label: 'Side Swept' },
  { id: 'braid', label: 'Moon Braid' },
  { id: 'crest', label: 'Star Crest' },
  { id: 'cascade', label: 'Silken Cascade' },
] as const;

export const TAIL_STYLES = [
  { id: 'swish', label: 'Big Swish' },
  { id: 'curl', label: 'Curly' },
  { id: 'ribbon', label: 'Ribbon Tail' },
  { id: 'braid', label: 'Moon Braid' },
  { id: 'puff', label: 'Cloud Puff' },
  { id: 'plume', label: 'Dream Plume' },
] as const;

export const HORN_STYLES = [
  { id: 'classic', label: 'Classic' },
  { id: 'star', label: 'Star Tip' },
  { id: 'spiral', label: 'Spiral' },
  { id: 'short', label: 'Little Horn' },
  { id: 'crystal', label: 'Crystal Tip' },
  { id: 'moon', label: 'Moon Horn' },
] as const;

export const MARKINGS = [
  { id: 'none', label: 'No Marking' },
  { id: 'star', label: 'Star' },
  { id: 'heart', label: 'Heart' },
  { id: 'moon', label: 'Moon' },
  { id: 'freckles', label: 'Freckles' },
  { id: 'sparkles', label: 'Sparkles' },
] as const;

export const MARKING_COLOURS = [
  { id: 'classic', label: 'Classic', value: 0xfff3bd },
  { id: 'rose', label: 'Rose', value: 0xe46895 },
  { id: 'plum', label: 'Plum', value: 0x9054b0 },
  { id: 'aqua', label: 'Aqua', value: 0x53c1c2 },
  { id: 'gold', label: 'Gold', value: 0xf1bd51 },
  { id: 'mint', label: 'Mint', value: 0x86d5a5 },
  { id: 'sky', label: 'Sky', value: 0x72b8eb },
  { id: 'pearl', label: 'Pearl', value: 0xf4edff },
  { id: 'black', label: 'Black', value: 0x302b36 },
] as const;

export const ACCESSORIES = [
  { id: 'none', label: 'No Accessory' },
  { id: 'flower', label: 'Flower Clip' },
  { id: 'bow', label: 'Little Bow' },
  { id: 'bell', label: 'Silver Bell' },
  { id: 'crown', label: 'Tiny Crown' },
  { id: 'ribbon', label: 'Neck Ribbon' },
  { id: 'scarf', label: 'Cosy Scarf' },
  { id: 'glasses', label: 'Star Glasses' },
] as const;

export type CustomColourId = `#${string}`;
export type BodyColourId = (typeof BODY_COLOURS)[number]['id'] | CustomColourId;
export type EyeColourId = (typeof EYE_COLOURS)[number]['id'] | CustomColourId;
export type HairColourId = (typeof HAIR_COLOURS)[number]['id'] | CustomColourId;
export type ManeStyleId = (typeof MANE_STYLES)[number]['id'];
export type TailStyleId = (typeof TAIL_STYLES)[number]['id'];
export type HornStyleId = (typeof HORN_STYLES)[number]['id'];
export type MarkingId = (typeof MARKINGS)[number]['id'];
export type MarkingColourId = (typeof MARKING_COLOURS)[number]['id'] | CustomColourId;
export type AccessoryId = (typeof ACCESSORIES)[number]['id'];

export interface UnicornAppearance {
  bodyColour: BodyColourId;
  eyeColour: EyeColourId;
  maneStyle: ManeStyleId;
  maneColour: HairColourId;
  tailStyle: TailStyleId;
  tailColour: HairColourId;
  hornStyle: HornStyleId;
  marking: MarkingId;
  markingColour?: MarkingColourId;
  accessory: AccessoryId;
}

export const UNICORN_COSMETIC_REGISTRY = {
  bodyColour: BODY_COLOURS,
  eyeColour: EYE_COLOURS,
  maneStyle: MANE_STYLES,
  maneColour: HAIR_COLOURS,
  tailStyle: TAIL_STYLES,
  tailColour: HAIR_COLOURS,
  hornStyle: HORN_STYLES,
  marking: MARKINGS,
  markingColour: MARKING_COLOURS,
  accessory: ACCESSORIES,
} as const satisfies Record<keyof UnicornAppearance, readonly { id: string; label: string }[]>;

export const DEFAULT_UNICORN_APPEARANCE: Required<UnicornAppearance> = {
  bodyColour: 'cream',
  eyeColour: 'violet',
  maneStyle: 'soft',
  maneColour: 'plum',
  tailStyle: 'swish',
  tailColour: 'plum',
  hornStyle: 'classic',
  marking: 'star',
  markingColour: 'classic',
  accessory: 'flower',
};

export const DEFAULT_UNICORN_NAME = 'Starlight';

function validId<T extends readonly { id: string }[]>(
  choices: T,
  value: string | undefined,
  fallback: T[number]['id'],
): T[number]['id'] {
  return choices.some((choice) => choice.id === value) ? (value as T[number]['id']) : fallback;
}

export function isCustomColour(value: string | undefined): value is CustomColourId {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}

function validColourId<T extends readonly { id: string }[]>(
  choices: T,
  value: string | undefined,
  fallback: T[number]['id'] | CustomColourId,
): T[number]['id'] | CustomColourId {
  if (isCustomColour(value)) return value.toLowerCase() as CustomColourId;
  return choices.some((choice) => choice.id === value) ? (value as T[number]['id']) : fallback;
}

export function hornWork(look: UnicornAppearance | Record<string, string>): string {
  const code = 'hornWork' in look ? look.hornWork : '';
  return typeof code === 'string' && /^[0-4][0-3][0-4]$/.test(code) ? code : '000';
}

export function parseUnicornAppearance(
  values: Readonly<Record<string, string>>,
): Required<UnicornAppearance> {
  return {
    ...(hornWork(values) === '000' ? {} : { hornWork: hornWork(values) }),
    bodyColour: validColourId(
      BODY_COLOURS,
      values.bodyColour,
      DEFAULT_UNICORN_APPEARANCE.bodyColour,
    ),
    eyeColour: validColourId(EYE_COLOURS, values.eyeColour, DEFAULT_UNICORN_APPEARANCE.eyeColour),
    maneStyle: validId(MANE_STYLES, values.maneStyle, DEFAULT_UNICORN_APPEARANCE.maneStyle),
    maneColour: validColourId(
      HAIR_COLOURS,
      values.maneColour,
      DEFAULT_UNICORN_APPEARANCE.maneColour,
    ),
    tailStyle: validId(TAIL_STYLES, values.tailStyle, DEFAULT_UNICORN_APPEARANCE.tailStyle),
    tailColour: validColourId(
      HAIR_COLOURS,
      values.tailColour,
      DEFAULT_UNICORN_APPEARANCE.tailColour,
    ),
    hornStyle: validId(HORN_STYLES, values.hornStyle, DEFAULT_UNICORN_APPEARANCE.hornStyle),
    marking: validId(MARKINGS, values.marking, DEFAULT_UNICORN_APPEARANCE.marking),
    markingColour: validColourId(
      MARKING_COLOURS,
      values.markingColour,
      DEFAULT_UNICORN_APPEARANCE.markingColour,
    ),
    accessory: validId(ACCESSORIES, values.accessory, DEFAULT_UNICORN_APPEARANCE.accessory),
  };
}

export function serialiseUnicornAppearance(appearance: UnicornAppearance): Record<string, string> {
  return {
    ...appearance,
    markingColour: appearance.markingColour ?? DEFAULT_UNICORN_APPEARANCE.markingColour,
  };
}

export function normaliseUnicornName(value: string): string {
  const trimmed = value.trim().replace(/\s+/g, ' ').slice(0, 16);
  return trimmed || DEFAULT_UNICORN_NAME;
}

function randomChoice<T>(values: readonly T[], random: () => number): T {
  const index = Math.min(values.length - 1, Math.floor(random() * values.length));
  return values[Math.max(0, index)];
}

export function randomiseUnicornAppearance(
  random: () => number = Math.random,
): Required<UnicornAppearance> {
  return {
    bodyColour: randomChoice(BODY_COLOURS, random).id,
    eyeColour: randomChoice(EYE_COLOURS, random).id,
    maneStyle: randomChoice(MANE_STYLES, random).id,
    maneColour: randomChoice(HAIR_COLOURS, random).id,
    tailStyle: randomChoice(TAIL_STYLES, random).id,
    tailColour: randomChoice(HAIR_COLOURS, random).id,
    hornStyle: randomChoice(HORN_STYLES, random).id,
    marking: randomChoice(MARKINGS, random).id,
    markingColour: randomChoice(MARKING_COLOURS, random).id,
    accessory: randomChoice(ACCESSORIES, random).id,
  };
}

export function validateUnicornCosmeticRegistry(): string[] {
  const issues: string[] = [];
  for (const [category, choices] of Object.entries(UNICORN_COSMETIC_REGISTRY)) {
    const seen = new Set<string>();
    for (const choice of choices) {
      if (!choice.id.trim()) {
        issues.push(`${category} contains a blank cosmetic id`);
      }
      if (!choice.label.trim()) {
        issues.push(`${category}:${choice.id} has a blank label`);
      }
      if (seen.has(choice.id)) {
        issues.push(`${category} contains duplicate id ${choice.id}`);
      }
      seen.add(choice.id);
    }
  }
  return issues;
}

export function colourValue(
  choices: readonly { id: string; value: number }[],
  id: string | undefined,
): number {
  if (isCustomColour(id)) return Number.parseInt(id.slice(1), 16);
  return choices.find((choice) => choice.id === id)?.value ?? choices[0].value;
}
