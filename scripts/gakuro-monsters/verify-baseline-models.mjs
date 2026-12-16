// From the repository root: node scripts/gakuro-monsters/verify-baseline-models.mjs [--browser]
// The nine reference roles use ten GLBs. This is not an art approval or a roster-wide audit.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { NodeIO, getBounds } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { build } from 'esbuild'
import sharp from 'sharp'

const models = [
  // Model, source / character, dex number, affinity, deck signature, next form.
  ['high-school-caretaker', 'sprites/high-school/characters/1.webp'],
  ['gremlin', 'グレムリン', 52, '魔', '大いたずら'],
  ['stray', '野良犬', 48, '草', '校庭一周'],
  ['hornet', 'スズメバチ', 50, '光', '黄金の軌跡'],
  ['goldfish', '水槽の金魚', 51, '水', '錦の波'],
  ['crow', '意地悪なカラス', 49, '光', '銀のつばさ'],
  ['schoolwyrm', '校舎の古龍', 47, '岩', '校舎の強振'],
  ['chalk', 'チョークの精', 41, '光', '一筆書き', 'golem'],
  ['golem', 'チョーク・ゴーレム', 42, '岩', '石灰の城'],
  ['nagi', 'sprites/gakuro-monsters/mikagami.webp'],
]
const requiredClips = id => {
  if (id === 'high-school-caretaker') return ['FieldReady']
  if (id === 'nagi') return ['meet', 'vs', 'summon', 'win', 'lose']
  const clips = ['idle','walk','attack','guard','hit','special','capture','evolve','win','swap']
  if (id === 'hornet' || id === 'goldfish') clips.push('study')
  return clips
}

const bundled = await build({
  entryPoints: ['src/mini-games/gakuro-monsters/biology.ts'],
  bundle:true, platform:'node', write:false, format:'esm'
})
const game = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].contents).toString('base64'))
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const finite = values => values && values.every(Number.isFinite)

function checkMesh(primitive, joints, textured) {
  assert.equal(primitive.getMode(), 4, 'expected triangles')
  const mat = primitive.getMaterial()
  assert(mat && finite(mat.getBaseColorFactor()), 'material')
  const attr = name => primitive.getAttribute(name)
  const pos = attr('POSITION'), normal = attr('NORMAL'), uv = attr('TEXCOORD_0')
  const weights = attr('WEIGHTS_0'), bones = attr('JOINTS_0')
  const n = pos.getCount()
  assert(n > 0)
  for (const a of [normal, weights, bones, textured ? uv : attr('COLOR_0')]) assert.equal(a?.getCount(), n)
  for (let i = 0; i < n; i++) {
    const sum = weights.getElement(i, []).reduce((a, v) => a + v, 0)
    assert(Math.abs(sum - 1) < .001 && weights.getElement(i, []).every(v => v >= 0), 'skin weights')
    assert(bones.getElement(i, []).every(v => Number.isInteger(v) && v >= 0 && v < joints), 'bone index')
    assert(Math.abs(Math.hypot(...normal.getElement(i, [])) - 1) < .025, 'non-unit normal')
    if (uv) assert(uv.getElement(i, []).every(v => Number.isFinite(v) && Math.abs(v) <= 4), 'UV')
  }
  const indices = primitive.getIndices()?.getArray() ?? Array.from({length:n}, (_, i) => i)
  assert(indices.length && indices.length % 3 === 0)
  const point = i => {
    const ix = indices[i]
    assert(Number.isInteger(ix) && ix >= 0 && ix < n, 'vertex index')
    return pos.getElement(ix, [])
  }
  for (let i = 0; i < indices.length; i += 3) {
    const a = point(i)
    const [x,y,z] = point(i + 1).map((v,k) => v - a[k])
    const [u,v,w] = point(i + 2).map((v,k) => v - a[k])
    assert(Math.hypot(y*w-z*v, z*u-x*w, x*v-y*u) > 1e-11, 'collapsed triangle')
  }
  return indices.length / 3
}

async function inspect([id, source, number, affinity, signature, next = ''], bytes) {
  const original = number ? 'enemy-illustrations/' + source + '.svg' : source
  assert(readFileSync('public/' + original).length > 0, 'missing illustration')
  if (number) {
    assert.equal(game.ids[number - 1], id)
    assert.equal(game.name(id), source)
    assert.equal(game.species[id][1], affinity)
    assert.equal(game.nextForm(id), next)
    const friend = {...game.friend(id), xp:20}
    const deck = game.deck(friend), moves = game.moves(friend)
    assert(deck.every(i => moves[i]?.name) && deck.some(i => moves[i].name === signature), 'default deck')
  }
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF')
  assert.equal(bytes.readUInt32LE(4), 2)
  assert.equal(bytes.readUInt32LE(8), bytes.length)
  const json = JSON.parse(bytes.toString('utf8',20,20 + bytes.readUInt32LE(12)))
  assert([...json.buffers, ...(json.images ?? [])].every(x => !x.uri), 'external dependencies')
  const root = (await io.readBinary(bytes)).getRoot()
  const scene = root.listScenes()[0]
  const senior = id === 'high-school-caretaker'
  assert.equal(scene.listChildren()[0].getName(), senior ? 'SeniorRig' : id, 'model identity')
  const {min,max} = getBounds(scene)
  // The quantized senior's bind bounds are normalized, not world-space metres.
  const h = max[1] - min[1]
  assert(finite(min) && finite(max) && h > .6 && h < 3 && min[0] < 0 && max[0] > 0, 'scale or origin')
  if (!senior) assert(min[1] >= -.01 && min[1] <= .5, 'unexpected base height')
  for (const a of root.listAccessors()) assert(finite(a.getArray()), 'non-finite accessor')
  const textures = root.listTextures()
  if (!senior) assert(textures.length && root.listMaterials().some(m => m.getBaseColorTexture()), 'texture reference')
  for (const tex of textures) {
    assert(tex.getImage() && tex.getMimeType() === 'image/png', 'embedded PNG')
    const {info} = await sharp(tex.getImage()).raw().toBuffer({resolveWithObject:true})
    assert(info.width > 0 && info.height > 0 && Math.max(info.width,info.height) <= 2048, 'texture size')
  }
  const joints = root.listSkins()[0].listJoints().length
  assert(joints > 0)
  let triangles = 0
  for (const node of root.listNodes()) {
    if (!node.getMesh()) continue
    assert.equal(node.getSkin()?.listJoints().length, joints)
    for (const p of node.getMesh().listPrimitives()) triangles += checkMesh(p, joints, !senior)
  }
  // Broad ceiling for the largest benchmark, not an art or per-class quality grade.
  assert(triangles > 0 && triangles <= 60000, 'triangle budget')
  const clips = root.listAnimations()
  for (const name of requiredClips(id)) {
    const clip = clips.find(c => c.getName() === name)
    assert(clip?.listChannels().length, 'missing clip: ' + name)
    for (const channel of clip.listChannels()) {
      const sampler = channel.getSampler()
      assert(channel.getTargetNode() && sampler.getOutput()?.getCount(), 'animation target')
      const times = sampler.getInput().getArray()
      assert(times.length && times.every((v,i) => v >= 0 && (!i || v > times[i-1])), 'key times')
    }
  }
  return {id, triangles, joints, clips:clips.length, bytes:bytes.length, sha256:createHash('sha256').update(bytes).digest('hex').slice(0,12)}
}

const report = []
for (const row of models) {
  const id = row[0], bytes = readFileSync('public/models/gakuro-monsters/' + id + '.glb')
  try { report.push(await inspect(row, bytes)) }
  catch (error) { throw new Error(id + ': ' + error.message, {cause:error}) }
}
console.table(report)

// A detached journal for the one evolutionary line. Never use browser storage here.
const sample = game.start('leaf')
assert(game.traceChalk(sample,[1,2,1]) && game.netChalk(sample))
const index = game.chalkIndex(sample), actor = sample.roster[index]
Object.assign(actor,{xp:20, bond:2, slots:[0,1,4]})
const old = JSON.stringify(sample)
assert.equal(actor.id, 'chalk')
game.evolve(actor,sample)
const restored = game.migrate(JSON.parse(JSON.stringify(sample)))
assert(game.valid(restored))
assert.deepEqual(game.migrate(JSON.parse(old)).roster[index].slots, restored.roster[index].slots)
assert.equal(restored.roster[index].id, 'golem')
assert.deepEqual(restored.caught.filter(id => id === 'chalk' || id === 'golem'), ['chalk','golem'])
assert.equal(game.deck(restored.roster[index]).filter(i => i === 5).length, 1)

if (process.argv.includes('--browser')) {
  const { chromium } = await import('playwright')
  const js = await build({
    stdin:{contents:`
      import * as THREE from 'three'
      import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
      const renderer = new THREE.WebGLRenderer({alpha:true})
      renderer.setSize(144,144)
      const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35,1,.01,50)
      scene.add(new THREE.HemisphereLight(0xffffff,0xddeeff,2.8))
      window.checkModel = async ({base64,names}) => {
        const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0))
        const {scene:model, animations} = await new GLTFLoader().parseAsync(bytes.buffer, '')
        scene.add(model)
        const mixer = new THREE.AnimationMixer(model)
        const gl = renderer.getContext(), pixels = new Uint8Array(144*144*4)
        let samples = 0
        for (const name of names) {
          const clip = THREE.AnimationClip.findByName(animations,name)
          mixer.stopAllAction()
          mixer.clipAction(clip).reset().play()
          for (const fraction of [0,.42]) {
            mixer.setTime(clip.duration * fraction)
            model.updateMatrixWorld(true)
            const box = new THREE.Box3().setFromObject(model,true)
            const center = box.getCenter(new THREE.Vector3())
            const size = box.getSize(new THREE.Vector3()).length()
            if (!(size > 0 && size < 15)) throw Error(name + ': invalid animated bounds')
            camera.position.copy(center).add(new THREE.Vector3(.3,.12,1.9).multiplyScalar(size))
            camera.lookAt(center)
            renderer.render(scene,camera)
            gl.readPixels(0,0,144,144,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
            if (gl.getError() !== gl.NO_ERROR || !pixels.some((v,i) => i%4===3 && v>127))
              throw Error(name + ': empty frame or GL error')
            samples++
          }
        }
        mixer.stopAllAction()
        mixer.uncacheRoot(model)
        scene.remove(model)
        model.traverse(node => {
          if (!node.isMesh) return
          node.skeleton?.dispose()
          node.geometry.dispose()
          for (const m of [node.material].flat()) {
            m.map?.dispose()
            m.emissiveMap?.dispose()
            m.dispose()
          }
        })
        return samples
      }
    `, resolveDir:process.cwd()},
    bundle:true, write:false, platform:'browser', format:'iife'
  })
  const browser = await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH || undefined,
    args:['--enable-unsafe-swiftshader']
  })
  try {
    const page = await browser.newPage({offline:true})
    const errors=[]
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
    await page.addScriptTag({content:js.outputFiles[0].text})
    let frames = 0
    for (const {id} of report) {
      const base64 = readFileSync('public/models/gakuro-monsters/' + id + '.glb').toString('base64')
      const names = requiredClips(id)
      try {
        frames += await page.evaluate(props => window.checkModel(props), {base64,names})
      } catch (error) { throw new Error(id + ': ' + error.message, {cause:error}) }
    }
    assert.deepEqual(errors,[])
    console.log('Offline GLTFLoader and WebGL checks:', report.length, 'models,', frames, 'frames')
  } finally { await browser.close() }
}
