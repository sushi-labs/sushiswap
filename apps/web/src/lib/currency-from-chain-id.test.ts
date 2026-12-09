import { EvmChainId, EvmNative, EvmToken, evmNativeAddress } from 'sushi/evm'
import { describe, expect, it } from 'vitest'
import { evmCurrencyFromToken } from './currency-from-chain-id'

const chainId = EvmChainId.ETHEREUM
const native = EvmNative.fromChainId(chainId)
const wrapped = native.wrap()

describe('evmCurrencyFromToken', () => {
  it('uses the chain native currency for a mixed-case native address', () => {
    const currency = evmCurrencyFromToken(chainId, {
      address: '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE',
      name: 'Wrapped Ether',
      symbol: 'WETH',
      decimals: 18,
    })

    expect(currency).toBeInstanceOf(EvmNative)
    expect(currency).toEqual(native)
  })

  it('uses the chain native currency for the canonical native address', () => {
    expect(
      evmCurrencyFromToken(chainId, { ...wrapped, address: evmNativeAddress }),
    ).toEqual(native)
  })

  it('preserves the wrapped native currency as an ERC-20', () => {
    const currency = evmCurrencyFromToken(chainId, wrapped)

    expect(currency).toBeInstanceOf(EvmToken)
    expect(currency).toEqual(wrapped)
  })
})
