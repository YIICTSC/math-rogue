// node scripts/gakuro-monsters/pack-senior.mjs <Blender-export-dir>
// No external textures or new runtime codecs. Keep NetGrip even without weights.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, quantize, prune } from '@gltf-transform/functions'
import { mkdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const doc = await io.read(join(process.argv[2], 'senior-raw.glb'))
const motion = doc.getRoot().listAnimations()[0].setName('FieldReady')
// Blender samples static channels; keep only the authored rotations.
for (const channel of motion.listChannels()) {
  if (channel.getTargetPath() !== 'rotation' ||
      !['Head', 'Tail', 'Chest', 'ForeR', 'Ears', 'Bag'].includes(channel.getTargetNode().getName())) {
    channel.dispose()
  }
}
for (const sampler of motion.listSamplers()) {
  if (!motion.listChannels().some(c => c.getSampler() === sampler)) sampler.dispose()
}
await doc.transform(dedup(), prune({ keepLeaves: true }),
  quantize({ quantizePosition: 15, quantizeNormal: 8, quantizeWeight: 8, quantizeColor: 8, cleanup: false }), prune({ keepLeaves: true }))
const directory = 'public/models/gakuro-monsters'
const target = join(directory,'high-school-caretaker.glb')
await mkdir(directory, { recursive:true })
await io.write(target, doc)
const root=(await io.read(target)).getRoot()
assert.ok(root.listNodes().some(n=>n.getName()==='NetGrip'))
assert.ok(root.listMeshes().some(m=>m.listPrimitives().some(p=>p.listTargets().length===2)))
assert.equal(root.listAnimations()[0].listChannels().length,6)
assert.equal(root.listTextures().length,0)
const triangles = root.listMeshes().flatMap(m=>m.listPrimitives()).reduce((a,p)=>a+p.getIndices().getCount()/3,0)
const bytes = (await stat(target)).size
console.log({triangles, bytes, joints:root.listSkins()[0].listJoints().length})
assert.ok(triangles>=15000 && triangles<=40000 && bytes<640*1024)
