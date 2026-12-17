import assert from 'node:assert/strict';
import { build } from 'esbuild';

const { outputFiles } = await build({
  stdin: { contents: "export * from './mount'; export * from './fantasiaEngine';",
    resolveDir: process.cwd() + '/src/mini-games/gakuro-fantasia' },
  bundle: true, write: false, platform: 'node', format: 'esm',
});
const { createFantasiaMotion, advanceFantasia, terrainHeight, MOUNT_STABLE,
  canMount, canDismount, isMountAreaSafe, advanceMounted, MOUNT_SPEED, FANTASIA_EXTENT } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));

const spawn = createFantasiaMotion();
assert.ok(canMount(spawn, 'heartland', false, false));
assert.ok(canMount({ ...spawn, ...MOUNT_STABLE }, 'heartland', false, false));
for (const region of ['salt-marsh', 'tide-cavern']) {
  assert.ok(!canMount(spawn, region, false, false));
  assert.ok(!canDismount(spawn, region));
}
for (const bad of [{ grounded: false }, { x: 12 }, { z: Infinity }, { x: NaN }]) {
  assert.ok(!canMount({ ...spawn, ...bad }, 'heartland', false, false));
}
assert.ok(!canMount(spawn, 'heartland', true, false));
assert.ok(!canMount(spawn, 'heartland', false, true));
const run = { ...spawn }, ride = { ...spawn };
for (let i = 0; i < 20; i++) {
  advanceFantasia(run, 0, 1, true, .05);
  advanceMounted(ride, 0, 1, .05);
}
assert.ok(ride.z < run.z);
assert.ok(Math.abs(spawn.z - ride.z - MOUNT_SPEED) < 1e-6);
assert.equal(ride.y, terrainHeight(ride.x, ride.z));
assert.ok(canDismount(ride, 'heartland'));
const restored = createFantasiaMotion(ride);
assert.equal(restored.z, ride.z);
assert.equal(restored.sprinting, false);
assert.ok(!canMount(restored, 'heartland', false, false));
const wall = createFantasiaMotion({ ...spawn, x: -7, z: 16 });
for (let i = 0; i < 40; i++) advanceMounted(wall, 0, 1, 1);
assert.ok(wall.z >= 12.72 && wall.z < 13 && !wall.moving);
assert.ok(!isMountAreaSafe(-7, 10));
assert.ok(!isMountAreaSafe(0, FANTASIA_EXTENT));
for (const [right, forward, dt] of [[1, 1, .05], [.25, 0, .05], [0, 1, 1], [NaN, 0, 1], [1, 1, -1]]) {
  const s = { ...spawn };
  advanceMounted(s, right, forward, dt);
  const expected = Math.min(1, Math.hypot(right, forward) || 0) * Math.max(0, Math.min(.05, dt)) * MOUNT_SPEED;
  assert.ok(Math.abs(Math.hypot(s.x - spawn.x, s.z - spawn.z) - expected) < 1e-6);
}
console.log('Windstride: safe stable, gates, busy/danger, last position, pace, analog input and swept wall collision passed.');
