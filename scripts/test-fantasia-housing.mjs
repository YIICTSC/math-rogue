import assert from 'node:assert/strict';
import { build } from 'esbuild';

const { outputFiles } = await build({
  stdin: { contents: "export * from './fantasiaHousing'; export * from './fantasiaInventory';",
    resolveDir: process.cwd() + '/src/mini-games/gakuro-fantasia' },
  bundle: true, write: false, platform: 'node', format: 'esm',
});
const {
  FANTASIA_HOME_PRICE: price, FANTASIA_HOME_STORAGE_CAPACITY: capacity,
  fantasiaHousingStorageWeight: weight, fantasiaHousingAction: act, readFantasiaHousing: read,
  newInventory, readInventory, inventoryStats,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));

const freeze = (object) => {
  if (object && typeof object === 'object') {
    for (const value of Object.values(object)) freeze(value);
    Object.freeze(object);
  }
  return object;
};
const expectError = (inventory, home, action, error) => assert.deepEqual(act(inventory, home, action), { ok: false, error });
const initial = freeze(newInventory());
for (const bad of [undefined, null, {}, { version: 2, storage: {} }, { version: 1, storage: [] },
  { version: 1, storage: { twig: NaN } }, { version: 1, storage: { twig: 0 } },
  { version: 1, storage: { twig: -1 } }, { version: 1, storage: { twig: 1.5 } },
  { version: 1, storage: { twig: '3' } }, { version: 1, storage: { ore: capacity } },
  { version: 1, storage: { unknown: 1 } }, JSON.parse('{"version":1,"storage":{"__proto__":1}}')]) {
  assert.equal(read(bad), null);
}
assert.equal(weight(read({ version: 1, storage: { twig: capacity } })), capacity);
assert.equal(read({ version: 1, storage: { twig: capacity, tea: 1 } }), null);
expectError(initial, undefined, { type: 'deposit', id: 'tea' }, 'not-owned');
expectError(initial, undefined, { type: 'buy' }, 'funds');
expectError(initial, { version: 1, storage: { twig: -9 } }, { type: 'buy' }, 'invalid');
expectError(initial, undefined, { type: 'hack', id: 'tea' }, 'invalid');
expectError(initial, undefined, { type: 'withdraw', id: '__proto__' }, 'invalid');

const buyer = freeze({ ...newInventory(), coins: price });
const purchase = act(buyer, undefined, { type: 'buy' });
assert.equal(purchase.ok, true);
assert.equal(purchase.inventory.coins, 0);
assert.equal(buyer.coins, price);
assert.deepEqual(purchase.housing, { version: 1, storage: {} });
expectError({ ...purchase.inventory, coins: price }, freeze(purchase.housing), { type: 'buy' }, 'owned');
expectError(purchase.inventory, purchase.housing, { type: 'deposit', id: 'stick' }, 'equipped');
expectError(purchase.inventory, purchase.housing, { type: 'withdraw', id: 'ore' }, 'missing');
expectError(purchase.inventory, purchase.housing, { type: 'deposit', id: 'ore' }, 'missing');
assert.deepEqual(purchase.housing.storage, {});

const deposited = act(freeze(purchase.inventory), purchase.housing, { type: 'deposit', id: 'tea' });
assert.equal(deposited.ok, true);
assert.deepEqual(deposited.housing.storage, { tea: 1 });
assert.deepEqual(deposited.inventory.bag, { stick: 1 });
assert.equal(purchase.inventory.bag.tea, 1);
assert.deepEqual(deposited.inventory.equipped, buyer.equipped);
const vaultReload = freeze(read(JSON.parse(JSON.stringify(deposited.housing))));
const recovered = act(deposited.inventory, vaultReload, { type: 'withdraw', id: 'tea' });
assert.equal(recovered.ok, true);
assert.deepEqual(recovered.inventory, purchase.inventory);
assert.deepEqual(recovered.housing, purchase.housing);

const spareInventory = freeze({ ...purchase.inventory, bag: { stick: 2, tea: 1 } });
const spare = act(spareInventory, purchase.housing, { type: 'deposit', id: 'stick' });
assert.equal(spare.ok, true);
assert.equal(spare.inventory.bag.stick, 1);
assert.equal(spare.inventory.equipped.hand, 'stick');
assert.equal(spare.housing.storage.stick, 1);
const fullChest = freeze({ version: 1, storage: { twig: capacity - 1, herb: 1 } });
expectError(spareInventory, fullChest, { type: 'deposit', id: 'tea' }, 'storage-full');
const fullBag = freeze({ ...newInventory(), bag: { stick: 1, twig: 38 } });
assert.equal(inventoryStats(fullBag).weight, 40);
expectError(fullBag, vaultReload, { type: 'withdraw', id: 'tea' }, 'heavy');
assert.deepEqual(fullChest.storage, { twig: capacity - 1, herb: 1 });
assert.deepEqual(vaultReload.storage, { tea: 1 });
assert.ok(readInventory(recovered.inventory));
console.log('Housing: ownership, coins, validation, bounded storage, equipped item safety, weight, immutability and reload passed.');
