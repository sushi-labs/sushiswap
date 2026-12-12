import { EvmChainId, EvmNative, METH, rETH, USDC, USDT } from 'sushi/evm'
import { describe, expect, it } from 'vitest'
import { getEvmSwapFee } from './fee'

const chainId = EvmChainId.ETHEREUM
const native = EvmNative.fromChainId(chainId)

describe('getEvmSwapFee', () => {
  it.each([
    { fromToken: USDC[chainId], toToken: USDT[chainId] },
    { fromToken: USDT[chainId], toToken: USDC[chainId] },
    { fromToken: METH[chainId], toToken: rETH[chainId] },
    { fromToken: native, toToken: native.wrap() },
    { fromToken: native.wrap(), toToken: native },
  ])('exempts $fromToken.symbol to $toToken.symbol', (tokens) => {
    expect(getEvmSwapFee(tokens)).toBe(0)
  })

  it('preserves configured fees for non-exempt pairs', () => {
    const tokens = { fromToken: native, toToken: USDC[chainId] }
    expect(getEvmSwapFee(tokens)).toBe(0.0035)
    expect(getEvmSwapFee({ ...tokens, fee: 0.001 })).toBe(0.001)
    expect(getEvmSwapFee({ ...tokens, fee: 0 })).toBe(0)
  })

  it('requires an exempt sender and any explicit recipient to be exempt', () => {
    const sender = '0xc6164db338890e7a5e05d8a066c4ad54379c5a33'
    const recipient = USDC[chainId].address
    const params = { fromToken: native, toToken: USDC[chainId], fee: 0.01 }
    expect(getEvmSwapFee({ ...params, sender })).toBe(0)
    expect(getEvmSwapFee({ ...params, sender, recipient: sender })).toBe(0)
    expect(getEvmSwapFee({ ...params, sender, recipient })).toBe(0.01)
    expect(
      getEvmSwapFee({ ...params, sender: recipient, recipient: sender }),
    ).toBe(0.01)
    expect(getEvmSwapFee({ ...params, recipient: sender })).toBe(0.01)
  })
})
