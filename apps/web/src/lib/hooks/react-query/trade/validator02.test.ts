import { zeroAddress } from 'viem'
import { describe, expect, it } from 'vitest'
import { evmTradeTransactionSchema } from './validator02'

describe('EVM trade calldata', () => {
  const tx = { from: zeroAddress, to: zeroAddress }

  it('accepts a variable number of hex bytes', () => {
    expect(
      evmTradeTransactionSchema.parse({ ...tx, data: '0xAbCd1234' }).data,
    ).toBe('0xabcd1234')
  })

  it.each(['abcd1234', '0xgggg1234', '0xabcdef123', '0x', '0xabcdef'])(
    'rejects malformed calldata %s',
    (data) => {
      expect(evmTradeTransactionSchema.safeParse({ ...tx, data }).success).toBe(
        false,
      )
    },
  )
})
