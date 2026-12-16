import { expect, it } from 'vitest'
import { evaluateRate } from './rate-expression'

type Step = Parameters<typeof evaluateRate>[0][number]

function constant(value: bigint): Step {
  return { op: 'CONST', args: [], value: String(value) }
}

function step(op: Step['op'], ...args: number[]): Step {
  return { op, args, value: null }
}

it('recomputes a 99% to 1% launch charge with chain time, clamped at both ends', () => {
  const program = [
    step('TIMESTAMP'),
    constant(1000n),
    step('SUB', 0, 1),
    constant(0n),
    step('MAX', 2, 3),
    constant(20n),
    step('MIN', 4, 5),
    constant(980000n),
    step('MUL_DIV', 6, 7, 5),
    constant(990000n),
    step('SUB', 9, 8),
  ]
  expect(evaluateRate(program)).toBeNull()
  expect(evaluateRate(program, 999n)).toBe(990000)
  expect(evaluateRate(program, 1008n)).toBe(598000)
  expect(evaluateRate(program, 1021n)).toBe(10000)
})

it('preserves integer precision, rounding and selection for signed inputs', () => {
  const program = [
    constant(-(2n ** 80n + 1n)),
    step('ABS', 0),
    constant(2n ** 80n),
    constant(1n),
    step('MUL_DIV', 1, 3, 2),
    step('MUL_DIV_UP', 1, 3, 2),
    step('LT', 4, 5),
    step('EQ', 4, 3),
    step('ADD', 6, 7),
    step('SELECT', 8, 5, 4),
  ]
  expect(evaluateRate(program)).toBe(2)
  expect(evaluateRate([...program, step('SELECT', 0, 8, 3)])).toBe(2)
  expect(
    evaluateRate([...program, step('LT', 5, 4), step('SELECT', 10, 8, 3)]),
  ).toBe(1)
  expect(evaluateRate([constant(0n)])).toBe(0)
})

it('rejects invalid programs, references, divisors and out-of-range values', () => {
  for (const nodes of [
    [],
    Array.from({ length: 65 }, () => constant(1n)),
    [step('CONST')],
    [step('ABS', 0)],
    [constant(1n), step('ADD', 0)],
    [constant(1n), step('ABS', 0.5)],
    [constant(0n), step('MUL_DIV', 0, 0, 0)],
    [constant(-1n), constant(1n), step('MUL_DIV_UP', 0, 1, 1)],
    [constant(1_000_001n)],
    [constant(-1n)],
    [constant(2n ** 255n), step('ADD', 0, 0), constant(1n)],
  ])
    expect(evaluateRate(nodes)).toBeNull()
})
