import { renderToStaticMarkup } from 'react-dom/server'
import { Amount } from 'sushi'
import { STELLAR_USDC, STELLAR_XLM, StellarChainId } from 'sushi/stellar'
import { expect, it, vi } from 'vitest'
import { PositionStats } from './position-stats'

const xlm = STELLAR_XLM[StellarChainId.STELLAR]
const usdc = STELLAR_USDC[StellarChainId.STELLAR]
const position = {
  principalToken0: Amount.fromHuman(xlm, 10),
  principalToken1: Amount.fromHuman(usdc, 5),
  feesToken0: Amount.fromHuman(xlm, 0),
  feesToken1: Amount.fromHuman(usdc, 0.25),
}
const usePrices = vi.fn()

vi.mock('@sushiswap/hooks', () => ({ useIsMounted: () => true }))
vi.mock('~stellar/providers', () => ({
  useStellarWallet: () => ({ isLoading: false }),
}))
vi.mock('~stellar/_common/lib/hooks/position/use-my-position', () => ({
  useMyPosition: () => ({ positions: [position, position], isLoading: false }),
}))
vi.mock('~evm/_common/ui/price-provider/price-provider/use-prices', () => ({
  usePrices: () => usePrices(),
}))

it('totals Stellar principal and unclaimed fees separately across positions', () => {
  usePrices.mockReturnValue({
    data: new Map([
      [xlm.address, 0.2],
      [usdc.address, 1],
    ]),
  })
  const html = renderToStaticMarkup(<PositionStats />)
  expect(html).toContain('$14.00')
  expect(html).toContain('>2<')
  expect(html).toContain('$0.50')
})

it('withholds a partial total when a nonzero amount has no price', () => {
  usePrices.mockReturnValue({ data: new Map([[usdc.address, 1]]) })
  const html = renderToStaticMarkup(<PositionStats />)
  expect(html).toContain('—')
  expect(html).toContain('$0.50')
})

it('keeps the count but hides cached USD amounts after a price error', () => {
  usePrices.mockReturnValue({
    isError: true,
    data: new Map([[usdc.address, 1]]),
  })
  const html = renderToStaticMarkup(<PositionStats />)
  expect(html).toContain('>2<')
  expect(html).toContain('Error')
  expect(html).not.toContain('$0.50')
})
