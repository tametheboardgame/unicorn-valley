import { ACCESSORIES, type AccessoryId, parseUnicornAppearance } from './UnicornAppearance';

export const TWINKLE_EQUIPPED_ITEM_APPEARANCE_KEY = 'shopAccessoryItemId';

type Appearance = Readonly<Record<string, string>>;

// Older profiles have only the style currently worn. Keep it on the first
// swap, without granting ownership of the corresponding shop product.
export function creatorAccessories(look: Appearance) {
  const styles = new Set(look.creatorAccessories?.split(','));
  if (!look[TWINKLE_EQUIPPED_ITEM_APPEARANCE_KEY])
    styles.add(parseUnicornAppearance(look).accessory);
  return ACCESSORIES.filter(({ id }) => id !== 'none' && styles.has(id));
}

export function withAccessory(
  before: Appearance,
  accessory: AccessoryId,
  itemId?: string,
  look: Appearance = before,
): Record<string, string> {
  const next: Record<string, string> = { ...look, accessory };
  const remembered = creatorAccessories(before).map(({ id }) => id);
  if (remembered.length) next.creatorAccessories = remembered.join(',');
  if (itemId) next[TWINKLE_EQUIPPED_ITEM_APPEARANCE_KEY] = itemId;
  else delete next[TWINKLE_EQUIPPED_ITEM_APPEARANCE_KEY];
  return next;
}
