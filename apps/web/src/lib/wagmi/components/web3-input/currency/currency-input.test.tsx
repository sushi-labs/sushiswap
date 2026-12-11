/** @vitest-environment jsdom */

import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { Amount } from 'sushi'
import { EvmChainId, EvmNative } from 'sushi/evm'
import { expect, it, vi } from 'vitest'
import { CurrencyInput, type CurrencyInputProps } from './currency-input'

const useAmountBalance = vi.hoisted(() => vi.fn())

vi.mock('src/lib/wallet/hooks/use-account', () => ({
  useAccount: () => '0x0000000000000000000000000000000000000001',
}))
vi.mock('~evm/_common/ui/balance-provider/use-balance', () => ({
  useAmountBalance,
}))
vi.mock(
  '~evm/_common/ui/price-provider/price-provider/use-currency-price',
  () => ({ useCurrencyPrice: () => ({ data: 1, isLoading: false }) }),
)

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const chainId = EvmChainId.ROBINHOOD
const currency = EvmNative.fromChainId(chainId)

it('uses the balance of the supplied wallet for the amount check', () => {
  useAmountBalance.mockReturnValue({
    data: Amount.fromHuman(currency, '1'),
    isLoading: false,
    isError: false,
  })
  const container = document.createElement('div')
  const root = createRoot(container)

  function render(wallet?: CurrencyInputProps<typeof chainId>['wallet']): void {
    act(() => {
      root.render(
        <CurrencyInput
          chainId={chainId}
          currency={currency}
          wallet={wallet}
          hideIcon
          type="INPUT"
          value="1.25"
        />,
      )
    })
  }

  try {
    render()
    expect(container.textContent).toContain('Exceeds Balance')

    render({
      account: '0x0000000000000000000000000000000000000002',
      balance: {
        data: Amount.fromHuman(currency, '2'),
        isLoading: false,
        isError: false,
      },
    })
    expect(useAmountBalance).toHaveBeenLastCalledWith(undefined)
    expect(container.textContent).not.toContain('Exceeds Balance')
  } finally {
    act(() => root.unmount())
  }
})
