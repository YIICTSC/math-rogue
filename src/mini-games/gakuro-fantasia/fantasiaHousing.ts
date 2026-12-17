import { inventoryStats, items, readInventory, type Bag, type Inventory, type Item, type ItemId } from './fantasiaInventory';

/** Local to a single saved campaign. Missing housing means the cottage is unowned. */
export interface FantasiaHousing {
  version: 1;
  storage: Bag;
}

export const FANTASIA_HOME_PRICE = 30;
export const FANTASIA_HOME_STORAGE_CAPACITY = 120;
const catalog: Record<ItemId, Item> = items;
const owns = (value: object, key: string) => Object.prototype.hasOwnProperty.call(value, key);
function isRecord(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
function isItemId(value: unknown): value is ItemId {
  return typeof value === 'string' && owns(items, value);
}

export function fantasiaHousingStorageWeight(housing: FantasiaHousing): number {
  return Object.entries(housing.storage).reduce((weight, [id, n]) =>
    weight + (isItemId(id) ? catalog[id].weight * n : 0), 0);
}

export function readFantasiaHousing(raw: unknown): FantasiaHousing | null {
  if (!isRecord(raw) || !owns(raw, 'version') || raw.version !== 1 || !owns(raw, 'storage') || !isRecord(raw.storage)) return null;
  const storage: Bag = {};
  for (const [id, count] of Object.entries(raw.storage)) {
    if (!isItemId(id) || typeof count !== 'number' || !Number.isInteger(count) ||
      count < 1 || count > FANTASIA_HOME_STORAGE_CAPACITY) return null;
    storage[id] = count;
  }
  const housing: FantasiaHousing = { version: 1, storage };
  return fantasiaHousingStorageWeight(housing) <= FANTASIA_HOME_STORAGE_CAPACITY ? housing : null;
}

export type FantasiaHousingAction =
  | { type: 'buy' }
  | { type: 'deposit' | 'withdraw'; id: ItemId };
export type FantasiaHousingError =
  | 'invalid' | 'owned' | 'funds' | 'not-owned' | 'missing' | 'equipped' | 'storage-full' | 'heavy';
export type FantasiaHousingResult =
  | { ok: true; inventory: Inventory; housing: FantasiaHousing }
  | { ok: false; error: FantasiaHousingError };

function moveOne(from: Bag, to: Bag, id: ItemId) {
  const remainder = (from[id] ?? 0) - 1;
  if (remainder) from[id] = remainder;
  else delete from[id];
  to[id] = (to[id] ?? 0) + 1;
}

/** Does not read/write the save, mutate either input, or assume the player is near the house. */
export function fantasiaHousingAction(
  inventory: Inventory, housing: FantasiaHousing | null | undefined, action: FantasiaHousingAction,
): FantasiaHousingResult {
  const fail = (error: FantasiaHousingError): FantasiaHousingResult => ({ ok: false, error });
  if (!action || !['buy', 'deposit', 'withdraw'].includes(action.type)) return fail('invalid');
  const nextInventory = readInventory(inventory);
  const nextHome = readFantasiaHousing(housing);
  if (!nextInventory || (housing != null && !nextHome)) return fail('invalid');

  if (action.type === 'buy') {
    if (nextHome) return fail('owned');
    if (nextInventory.coins < FANTASIA_HOME_PRICE) return fail('funds');
    return { ok: true, inventory: { ...nextInventory, coins: nextInventory.coins - FANTASIA_HOME_PRICE }, housing: { version: 1, storage: {} } };
  }

  const { id } = action;
  if (!isItemId(id)) return fail('invalid');
  if (!nextHome) return fail('not-owned');

  const item = catalog[id];
  if (action.type === 'deposit') {
    const count = nextInventory.bag[id] ?? 0;
    if (!count) return fail('missing');
    if (count === 1 && item.slot && nextInventory.equipped[item.slot] === id) return fail('equipped');
    if (fantasiaHousingStorageWeight(nextHome) + item.weight > FANTASIA_HOME_STORAGE_CAPACITY) return fail('storage-full');
    moveOne(nextInventory.bag, nextHome.storage, id);
  } else {
    if (!nextHome.storage[id]) return fail('missing');
    const stats = inventoryStats(nextInventory);
    if (stats.weight + item.weight > stats.capacity) return fail('heavy');
    moveOne(nextHome.storage, nextInventory.bag, id);
  }
  return { ok: true, inventory: nextInventory, housing: nextHome };
}
