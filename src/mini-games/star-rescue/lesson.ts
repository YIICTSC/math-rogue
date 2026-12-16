// The stage owns its settings. No clocks, storage or mutable global random state.
export type MathOp = 'add' | 'sub' | 'mul' | 'div'
export type Op = MathOp | 'mix'
export type Limit = 5 | 9 | 10 | 20
const operations: MathOp[] = ['add', 'sub', 'mul', 'div']

// Keep the v1 shuffle for saved addition/subtraction runs and equipment offers.
export function shuffled<T>(list: T[], seed: number) {
  let v = (seed | 0) || 87341
  for (let i = list.length - 1; i > 0; i--) {
    v ^= v << 13; v ^= v >>> 17; v ^= v << 5
    const j = (v >>> 0) % (i + 1)
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}

// One of each selected operation per block; index within its own shuffled
// question deck prevents repeats even if a new block changes the order.
export function question(seed: number, index: number, op: Op, limit: Limit, mix: readonly MathOp[] = operations) {
  const selected = op === 'mix' ? operations.filter(kind => mix.includes(kind)) : [op]
  if (!selected.length) throw new RangeError('Choose at least one operation')
  const turn = Math.floor(index / selected.length)
  // A stage has three questions. Cycle a seeded four-sign permutation so
  // crossing the boundary of a four-sign block never repeats a sign in it.
  const block = selected.length === 4 ? 0 : turn
  const kind = shuffled(selected, seed ^ Math.imul(block + 1, 0x9e3779b1))[index % selected.length]
  const pool: [number, number][] = []
  const table = limit === 5 ? 5 : 9
  if (kind === 'mul' || kind === 'div') {
    // The second number is always the number of groups in the visual hint.
    for (let perGroup = 1; perGroup <= table; perGroup++) {
      for (let groups = 1; groups <= table; groups++) {
        pool.push([kind === 'mul' ? perGroup : perGroup * groups, groups])
      }
    }
  } else {
    // Existing runs must regenerate exactly the same operands, including order.
    const first = limit === 9 ? 0 : 1
    for (let total = first; total <= limit; total++) {
      for (let n = first; n <= total; n++) pool.push([kind === 'add' ? total - n : total, n])
    }
  }
  const [a, b] = shuffled(pool, seed)[turn % pool.length]
  const answer = kind === 'add' ? a + b : kind === 'sub' ? a - b : kind === 'mul' ? a * b : a / b
  let others: number[]
  if (kind === 'mul') {
    // Adjacent facts from the same row/column, never zero or outside the table.
    const products = new Set<number>()
    for (const d of [-1, 1, -2, 2]) {
      if (a + d >= 1 && a + d <= table) products.add((a + d) * b)
      if (b + d >= 1 && b + d <= table) products.add(a * (b + d))
    }
    others = [...products]
  } else {
    const min = kind === 'div' ? 1 : 0
    const max = kind === 'div' ? table : limit
    others = [answer - 1, answer + 1, answer + 2, answer - 2].filter(n => n >= min && n <= max)
  }
  const wrong = shuffled(others, seed + index * 17).slice(0, limit === 5 ? 1 : 2)
  const options = shuffled([answer, ...wrong], Math.imul(seed + index + 1, 374761393))
  return {a, b, answer, options, op: kind}
}
