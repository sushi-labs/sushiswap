'use client'
import type {
  TerminalDefinition,
  TerminalMarket,
} from '@sushiswap/graph-client/data-api'
import { SlippageToleranceStorageKey } from '@sushiswap/hooks'
import { type ReactNode, useMemo } from 'react'
import { evmCurrencyFromToken } from 'src/lib/currency-from-chain-id'
import type { DirectPool } from 'src/lib/swap/direct-pool/types'
import { CheckerProvider } from 'src/lib/wagmi/systems/checker/provider'
import { EdgeProvider } from 'src/providers/edge-config-provider'
import type { EvmCurrency, LaunchpadV2ChainId } from 'sushi/evm'
import { DetailsInteractionTrackerProvider } from '~evm/[chainId]/(trade)/_ui/details-interaction-tracker-provider'
import { DerivedstateSimpleSwapProvider } from '~evm/[chainId]/(trade)/swap/_ui/derivedstate-simple-swap-provider'
import { EvmSimpleSwapTradeQuoteProvider } from '~evm/[chainId]/(trade)/swap/_ui/evm-simple-swap-trade-quote-provider'
import { defaultSwapEdgeConfig } from '~evm/[chainId]/(trade)/swap/swap-edge-config'
import { useMarketPair } from '../market/use-market-pair'
import { usePoolDetails, usePoolPrices } from '../pool-data-provider'
import { MarketOrder } from './market-order'

const slippageToleranceOptions = {
  storageKey: SlippageToleranceStorageKey.TerminalSwap,
  defaultValue: 'AUTO',
}

function sameCurrency(a: EvmCurrency, b: EvmCurrency): boolean {
  return a.type === 'native' || b.type === 'native'
    ? a.type === b.type
    : a.address.toLowerCase() === b.address.toLowerCase()
}

interface SwapTicketProps {
  def: TerminalDefinition
  chainId: LaunchpadV2ChainId
  initialAmount?: string
  /** Pays with this instead of the pool's quote token, routed by the aggregator. */
  payCurrency?: EvmCurrency
}

type SwapToken = {
  token: TerminalDefinition['token0']
  priceUsd: number | null
}

export function PoolSwapTicket({
  initialAmount,
}: {
  initialAmount?: string
}): ReactNode {
  const { chainId, definition, base, quote } = usePoolDetails()
  const { basePriceUsd, quotePriceUsd } = usePoolPrices()
  return (
    <SwapTicketForm
      def={definition}
      chainId={chainId}
      initialAmount={initialAmount}
      market={{
        base: { token: base, priceUsd: basePriceUsd },
        quote: { token: quote, priceUsd: quotePriceUsd },
      }}
    />
  )
}

export function SwapTicket({
  initialMarket,
  ...props
}: SwapTicketProps & { initialMarket?: TerminalMarket }): ReactNode {
  const market = useMarketPair(props.def, initialMarket)
  return <SwapTicketForm {...props} market={market} />
}

function SwapTicketForm({
  def,
  chainId,
  initialAmount,
  payCurrency,
  market: { base, quote },
}: SwapTicketProps & {
  market: { base: SwapToken; quote: SwapToken }
}): ReactNode {
  const quoteCurrency = useMemo(
    () => evmCurrencyFromToken(chainId, quote.token),
    [chainId, quote.token],
  )
  const to = useMemo(
    () => evmCurrencyFromToken(chainId, base.token),
    [chainId, base.token],
  )
  const from = payCurrency ?? quoteCurrency
  // The direct pool route only applies when paying with the pool's own quote.
  const paysQuote = sameCurrency(from, quoteCurrency)
  const pool = def
  const { deployment } = pool

  const directPool: DirectPool | undefined =
    paysQuote &&
    pool.__typename === 'TerminalUniswapV3Pool' &&
    'rate' in pool.fee &&
    (deployment === 'sushiswap-v3' || deployment === 'uniswap-v3')
      ? {
          address: pool.address,
          deployment,
          feeTier: pool.fee.rate,
          token0: pool.token0.address,
          token1: pool.token1.address,
        }
      : undefined

  return (
    <EdgeProvider config={defaultSwapEdgeConfig}>
      <CheckerProvider>
        <DerivedstateSimpleSwapProvider
          key={from.id}
          chainId={chainId}
          token0={from}
          token1={to}
          initialSwapAmount={initialAmount}
          persistToUrl={false}
          directPool={directPool}
          slippageToleranceOptions={slippageToleranceOptions}
        >
          <EvmSimpleSwapTradeQuoteProvider>
            <DetailsInteractionTrackerProvider>
              <MarketOrder
                baseAddress={base.token.address}
                basePriceUsd={base.priceUsd}
                quotePriceUsd={paysQuote ? quote.priceUsd : null}
              />
            </DetailsInteractionTrackerProvider>
          </EvmSimpleSwapTradeQuoteProvider>
        </DerivedstateSimpleSwapProvider>
      </CheckerProvider>
    </EdgeProvider>
  )
}
