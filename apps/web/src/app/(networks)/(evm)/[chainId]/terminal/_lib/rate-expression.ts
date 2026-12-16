import type { TerminalHookEffects } from '@sushiswap/graph-client/data-api'

// Mirrors data-api's terminal/domain/rate-expression.ts for GraphQL and SSE.
type Instruction = NonNullable<TerminalHookEffects['charge']>['rate'][number]

export const arity = {
  CONST: 0,
  TIMESTAMP: 0,
  ABS: 1,
  ADD: 2,
  SUB: 2,
  MIN: 2,
  MAX: 2,
  MUL_DIV: 3,
  MUL_DIV_UP: 3,
  LT: 2,
  EQ: 2,
  SELECT: 3,
} satisfies Record<Instruction['op'], number>

function evaluateInteger(
  nodes: readonly Instruction[],
  timestamp?: bigint,
): bigint | null {
  if (!nodes.length || nodes.length > 64) return null
  const values: bigint[] = []
  for (const { op, args, value } of nodes) {
    if (
      !Object.hasOwn(arity, op) ||
      !Array.isArray(args) ||
      args.length !== arity[op] ||
      args.some((i) => !Number.isInteger(i) || i < 0 || i >= values.length)
    )
      return null
    const a = values[args[0]!]!
    const b = values[args[1]!]!
    const c = values[args[2]!]!
    let result: bigint
    switch (op) {
      case 'CONST':
        if (typeof value !== 'string' || !/^-?\d{1,78}$/.test(value))
          return null
        result = BigInt(value)
        break
      case 'TIMESTAMP':
        if (timestamp === undefined) return null
        result = timestamp
        break
      case 'ABS':
        result = a < 0n ? -a : a
        break
      case 'ADD':
        result = a + b
        break
      case 'SUB':
        result = a - b
        break
      case 'MIN':
        // biome-ignore lint/complexity/useMathMinMax: Math.min cannot operate on bigint
        result = a < b ? a : b
        break
      case 'MAX':
        // biome-ignore lint/complexity/useMathMinMax: Math.max cannot operate on bigint
        result = a > b ? a : b
        break
      case 'LT':
        result = a < b ? 1n : 0n
        break
      case 'EQ':
        result = a === b ? 1n : 0n
        break
      case 'SELECT':
        result = a !== 0n ? b : c
        break
      case 'MUL_DIV_UP':
      case 'MUL_DIV':
        if (a < 0n || b < 0n || c <= 0n) return null
        result = (a * b + (op === 'MUL_DIV_UP' ? c - 1n : 0n)) / c
        break
    }
    // Bound intermediate sizes too, including repeated multiplication.
    if (result <= -(1n << 256n) || result >= 1n << 256n) return null
    values.push(result)
  }
  return values.at(-1)!
}

/** Return millionths, or null for a malformed or unsupported program. */
export function evaluateRate(
  nodes: readonly Instruction[],
  timestamp?: bigint,
): number | null {
  const rate = evaluateInteger(nodes, timestamp)
  if (rate === null) return null
  return rate < 0n || rate > 1_000_000n ? null : Number(rate)
}
