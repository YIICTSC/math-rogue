import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { Box3, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const root = process.argv[2] ?? 'public/models/gakuro-island';
globalThis.self ??= globalThis;
const loader = new GLTFLoader();
async function files(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const paths = await Promise.all(entries.map(entry => entry.isDirectory()
    ? files(join(dir, entry.name))
    : entry.isFile() && entry.name.endsWith('.glb') ? [join(dir, entry.name)] : []));
  return paths.flat().sort();
}
const paths = await files(root);
assert(paths.length >= 52, 'existing island models must not disappear');
let bytes = 0;
let triangles = 0;
for (const path of paths) {
  const label = relative(root, path);
  const file = await readFile(path);
  assert(file.length >= 20, label);
  assert.equal(file.readUInt32LE(0), 0x46546c67, label);
  assert.equal(file.readUInt32LE(4), 2, label);
  assert.equal(file.readUInt32LE(8), file.length, label);
  const jsonBytes = file.readUInt32LE(12);
  assert.equal(file.readUInt32LE(16), 0x4e4f534a, label);
  assert(jsonBytes > 0 && jsonBytes <= file.length - 20, label);
  const manifest = JSON.parse(file.subarray(20, 20 + jsonBytes).toString('utf8'));
  assert.equal(manifest.asset.version, '2.0', label);
  assert(![...manifest.buffers ?? [], ...manifest.images ?? []].some(entry => entry.uri), label + ' needs an external file');
  const data = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
  const { scene } = await loader.parseAsync(data, '');
  scene.updateMatrixWorld(true);
  const bounds = new Box3().setFromObject(scene);
  const size = bounds.getSize(new Vector3()).toArray();
  assert(!bounds.isEmpty() && size.every(value => Number.isFinite(value) && value > 0), label + ' has no 3D bounds');
  let count = 0;
  scene.traverse(node => {
    if (!node.isMesh) return;
    const geometry = node.geometry;
    assert(geometry.attributes.position?.count > 0, label + ' has an empty mesh');
    const faces = (geometry.index?.count ?? geometry.attributes.position.count) / 3;
    assert(Number.isInteger(faces) && faces > 0, label + ' has no triangular faces');
    count += faces;
  });
  assert(count > 0, label + ' has no renderable meshes');
  bytes += file.length;
  triangles += count;
}
console.log(JSON.stringify({ scope: 'shipped island GLB assets', models: paths.length, bytes, triangles }));
