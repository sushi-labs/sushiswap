import type {
  getTerminalDefinition,
  TerminalPoolKey,
} from '@sushiswap/graph-client/data-api'
import { expect, expectTypeOf, it } from 'vitest'
import { validatedKey } from './definition'

const pool = '0x00000000000000000000000000000000000000a2'
const id = `0x${'ab'.repeat(32)}`
it('accepts pool keys in the encoded segment supplied by Next', () => {
  for (const key of [`4663:${pool}`, `4663:${pool}:${id}`]) {
    expect(validatedKey(4663, encodeURIComponent(key))).toBe(key)
    expect(validatedKey(4663, key)).toBe(key)
    expect(
      validatedKey(
        4663,
        key.replace(/[a-f]/g, (c) => c.toUpperCase()),
      ),
    ).toBe(key)
  }
})
it('rejects bare addresses, wrong chains and malformed singleton ids', () => {
  expect(() => validatedKey(4663, pool)).toThrow()
  expect(() => validatedKey(5042, `4663:${pool}`)).toThrow()
  expect(() => validatedKey(4663, `4663:${pool}:0x123`)).toThrow()
})

it('uses the same branded key for validation and GraphQL', () => {
  expectTypeOf(validatedKey).returns.toEqualTypeOf<TerminalPoolKey>()
  expectTypeOf<
    Parameters<typeof getTerminalDefinition>[0]['key']
  >().toEqualTypeOf<TerminalPoolKey>()
  expectTypeOf<string>().not.toMatchTypeOf<TerminalPoolKey>()
})
