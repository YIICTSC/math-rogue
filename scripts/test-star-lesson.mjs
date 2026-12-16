// node scripts/test-star-lesson.mjs
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {build} from 'esbuild'

const result = await build({
  entryPoints: ['src/mini-games/star-rescue/lesson.ts'],
  bundle: true, write: false, platform: 'node', format: 'esm'
})
const {question} = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'))

// Golden digest of 432 original v1 questions (including the exact answer order).
const digest = createHash('sha256')
for (const seed of [1, 2, 42, 54321, 0x80000000, 0xffffffff]) {
  for (const op of ['add', 'sub']) for (const limit of [5, 10, 20]) {
    for (let i = 0; i < 12; i++) {
      const {a, b, answer, options} = question(seed, i, op, limit)
      digest.update(JSON.stringify([a, b, answer, options]))
    }
  }
}
assert.equal(digest.digest('hex'), 'e81a09f9ab7f85be17387d749a3825e4c6913762122b157b0722187f0af68c53')

const ops = ['add', 'sub', 'mul', 'div']
const seeds = [...Array.from({length: 128}, (_, i) => i + 1), 0x80000000, 0xffffffff]
let checks = 0
for (const limit of [5, 9, 10, 20]) {
  const table = limit === 5 ? 5 : 9
  const seen = Object.fromEntries(ops.map(op => [op, new Set()]))
  // Four individual operations and all eleven combinations of two or more.
  for (let mask = 1; mask < 16; mask++) {
    const mix = Object.freeze(ops.filter((_, i) => mask & (1 << i)))
    const mode = mix.length === 1 ? mix[0] : 'mix'
    for (const seed of seeds) {
      const equations = new Set()
      const block = new Set()
      const stage = new Set()
      for (let i = 0; i < 12; i++) {
        const q = question(seed, i, mode, limit, mix)
        assert.deepEqual(q, question(seed, i, mode, limit, [...mix].reverse()))
        const {a, b, answer, op, options} = q
        assert.ok(mix.includes(op))
        stage.add(op)
        if (i % 3 === 2) {
          assert.equal(stage.size, Math.min(3, mix.length))
          stage.clear()
        }
        block.add(op)
        if ((i + 1) % mix.length === 0) {
          assert.equal(block.size, mix.length)
          block.clear()
        }
        equations.add([op, a, b].join(':'))
        seen[op].add([a, b].join(':'))
        assert.ok([a, b, answer, ...options].every(n => Number.isInteger(n) && n >= 0))
        assert.equal(options.length, limit === 5 ? 2 : 3)
        assert.equal(new Set(options).size, options.length)
        assert.equal(options.filter(n => n === answer).length, 1)
        if (op === 'mul' || op === 'div') {
          const perGroup = op === 'mul' ? a : answer
          assert.ok(perGroup >= 1 && perGroup <= table && b >= 1 && b <= table)
          assert.equal(perGroup * b, op === 'mul' ? answer : a)
          assert.ok(options.every(n => n >= 1 && n <= (op === 'mul' ? table * table : table)))
          if (op === 'mul') {
            assert.ok(options.every(n => [a,b].some(f => n % f === 0 && n / f <= table)))
          }
        } else {
          assert.equal(answer, op === 'add' ? a + b : a - b)
          assert.ok([a, b, ...options].every(n => n <= limit))
        }
        checks++
      }
      assert.equal(equations.size, 12)
    }
  }
  for (let a = 1; a <= table; a++) for (let b = 1; b <= table; b++) {
    assert.ok(seen.mul.has(a + ':' + b))
    assert.ok(seen.div.has((a * b) + ':' + b))
  }
  if (limit === 9) {
    assert.equal(seen.add.size, 55)
    assert.equal(seen.sub.size, 55)
  }
}
assert.throws(() => question(1, 0, 'mix', 9, []), RangeError)
console.log('PASS: ' + checks + ' questions, all operator sets and levels; 432 exact v1 replays')
