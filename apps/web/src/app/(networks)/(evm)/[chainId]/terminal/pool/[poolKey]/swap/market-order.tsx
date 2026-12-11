'use client'
import { isTerminalChainId } from '@sushiswap/graph-client/data-api'
import { useSlippageTolerance } from '@sushiswap/hooks'
import {
  Currency,
  classNames,
  SettingsModule,
  SettingsOverlay,
  Tabs,
  TabsList,
  TabsTrigger,
  TextField,
} from '@sushiswap/ui'
import { useQueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import type { ConnectProps } from 'src/lib/wagmi/systems/checker/connect'
import {
  type EvmAddress,
  type EvmChainId,
  evmNativeAddress,
  type LaunchpadV2ChainId,
} from 'sushi/evm'
import { useAmountBalance } from '~evm/_common/ui/balance-provider/use-balance'
import {
  useDerivedStateSimpleSwap,
  useSimpleSwapTradeQuote,
} from '~evm/[chainId]/(trade)/swap/_ui/derivedstate-simple-swap-provider'
import { SimpleSwapTradeButton } from '~evm/[chainId]/(trade)/swap/_ui/simple-swap-trade-button'
import { EvmSimpleSwapTradeReviewDialog } from '~evm/[chainId]/(trade)/swap/_ui/simple-swap-trade-review-dialog/evm-simple-swap-trade-review-dialog'
import type { SimpleSwapTradeReviewDialogProps } from '~evm/[chainId]/(trade)/swap/_ui/simple-swap-trade-review-dialog/types'
import { formatAmount } from '../../../_lib/format'
import { refreshTerminalBalances } from '../../../_lib/terminal-balance-refresh'
import { useTerminalWallet } from '../../../_lib/terminal-wallet-provider'
import { TerminalConnectButton } from '../../../_ui/terminal-connect-button'
import {
  terminalTabList,
  terminalTabTrigger,
} from '../../../_ui/terminal-styles'
import { buyPresets, sellPresets } from './order-presets'

const sides = ['Buy', 'Sell'] as const
const futureOrderTypes = ['Limit', 'DCA', 'Adv'] as const

function exchangeRate(
  input: number | null,
  output: number | null,
): number | null {
  if (input === null || output === null || input <= 0 || output <= 0)
    return null
  const rate = input / output
  return Number.isFinite(rate) && rate > 0 ? rate : null
}

function ConnectTerminalWallet({
  children,
  fullWidth = true,
  size,
  variant,
}: ConnectProps): ReactNode {
  const { address } = useTerminalWallet()
  if (address) return children

  return (
    <TerminalConnectButton fullWidth={fullWidth} size={size} variant={variant}>
      Connect Terminal Wallet
    </TerminalConnectButton>
  )
}

function TerminalSwapTradeReviewDialog(
  props: SimpleSwapTradeReviewDialogProps,
): ReactNode {
  const queryClient = useQueryClient()

  function refreshConfirmedBalances(chainId: EvmChainId, address: EvmAddress) {
    if (isTerminalChainId(chainId)) {
      refreshTerminalBalances(queryClient, chainId, [address])
    }
  }

  return (
    <EvmSimpleSwapTradeReviewDialog
      {...props}
      refreshConfirmedBalances={refreshConfirmedBalances}
    />
  )
}

export function MarketOrder({
  baseAddress,
  basePriceUsd,
  quotePriceUsd,
}: {
  baseAddress: EvmAddress
  basePriceUsd: number | null
  quotePriceUsd: number | null
}) {
  const {
    state: {
      token0: fromToken,
      token1: toToken,
      swapAmount,
      swapAmountString,
      slippageToleranceOptions,
    },
    mutate: { switchTokens, setSwapAmount },
  } = useDerivedStateSimpleSwap<LaunchpadV2ChainId>()

  const { data: tradeQuote } = useSimpleSwapTradeQuote()
  const { data: balance } = useAmountBalance(fromToken)
  const [slippage] = useSlippageTolerance(
    slippageToleranceOptions?.storageKey,
    slippageToleranceOptions?.defaultValue,
  )
  const slippageLabel = slippage === 'AUTO' ? 'Auto' : `${slippage}%`
  const buying =
    toToken?.wrap().address.toLowerCase() === baseAddress.toLowerCase() ||
    (toToken?.type === 'native' &&
      baseAddress.toLowerCase() === evmNativeAddress.toLowerCase())
  const presets = buying
    ? buyPresets(quotePriceUsd)
    : sellPresets(fromToken, balance)

  const quotedRate =
    tradeQuote?.amountIn &&
    tradeQuote.amountOut &&
    tradeQuote.amountIn.currency.id === fromToken?.id &&
    tradeQuote.amountOut.currency.id === toToken?.id &&
    tradeQuote.amountIn.amount === swapAmount?.amount
      ? exchangeRate(
          Number(tradeQuote.amountOut.toString()),
          Number(tradeQuote.amountIn.toString()),
        )
      : null

  const rate =
    quotedRate ??
    (buying
      ? exchangeRate(quotePriceUsd, basePriceUsd)
      : exchangeRate(basePriceUsd, quotePriceUsd))

  function settings(trigger: ReactNode): ReactNode {
    return (
      <SettingsOverlay
        modules={[SettingsModule.SlippageTolerance]}
        options={{ slippageTolerance: slippageToleranceOptions }}
      >
        {trigger}
      </SettingsOverlay>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        role="group"
        aria-label="Side"
        className="grid h-11 grid-cols-2 rounded-full border border-accent bg-muted p-0.5"
      >
        {sides.map((side) => {
          const selected = (side === 'Buy') === buying
          return (
            <button
              key={side}
              type="button"
              aria-pressed={selected}
              onClick={() => {
                if (!selected) switchTokens()
              }}
              className={classNames(
                'rounded-full text-base font-medium transition-colors',
                selected
                  ? side === 'Buy'
                    ? 'bg-green text-white'
                    : 'bg-red text-white'
                  : 'text-muted-foreground hover:text-primary',
              )}
            >
              {side}
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <Tabs value="market">
          <TabsList variant="underline" className={terminalTabList}>
            <TabsTrigger
              value="market"
              variant="underline"
              className={terminalTabTrigger}
            >
              Market
            </TabsTrigger>
            {/* Limit, DCA and Advanced need their own order providers. */}
            {futureOrderTypes.map((type) => (
              <TabsTrigger key={type} value={type} variant="underline" disabled>
                {type}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {balance ? (
          <span className="max-w-full truncate rounded-full border border-accent bg-muted px-2 py-1 text-xs tabular-nums text-muted-foreground">
            Balance {formatAmount(Number(balance.toString()))}{' '}
            {fromToken?.symbol}
          </span>
        ) : null}
      </div>
      <div className="overflow-hidden rounded-[22px] border border-accent bg-muted">
        <div className="flex min-h-[54px] items-center justify-between gap-3 px-4 py-2">
          <label
            htmlFor="terminal-order-amount"
            className="text-sm text-muted-foreground"
          >
            Amount
          </label>
          <span className="flex min-w-0 items-center gap-2">
            <TextField
              id="terminal-order-amount"
              type="number"
              variant="naked"
              inputMode="decimal"
              placeholder="0.0"
              className="!h-auto !min-h-0 !p-0 text-right text-xl"
              value={swapAmountString}
              onValueChange={setSwapAmount}
            />
            {fromToken ? (
              <Currency.Icon
                currency={fromToken}
                width={18}
                height={18}
                disableLink
              />
            ) : null}
          </span>
        </div>
        <div
          role="group"
          aria-label={buying ? 'Buy amount presets' : 'Sell amount presets'}
          className="grid divide-x divide-accent"
          style={{
            gridTemplateColumns: `repeat(${presets.length}, minmax(0, 1fr))`,
          }}
        >
          {presets.map(({ label, amount }) => (
            <button
              key={label}
              type="button"
              disabled={amount === null}
              onClick={() => {
                if (amount !== null) setSwapAmount(amount)
              }}
              className="h-10 text-sm text-muted-foreground transition-colors enabled:hover:bg-accent enabled:hover:text-primary disabled:opacity-50"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2.5 [&_[data-slot=swap-review-trigger]]:mt-0">
        <p className="truncate text-[13px] leading-5 text-muted-foreground">
          <span className="sr-only">
            {quotedRate === null ? 'Market rate: ' : 'Quoted rate: '}
          </span>
          {rate !== null && fromToken && toToken
            ? `1 ${fromToken.symbol} = ${formatAmount(rate)} ${toToken.symbol}`
            : '—'}
        </p>
        <div>
          <SimpleSwapTradeButton
            ConnectionCheck={ConnectTerminalWallet}
            TradeReviewDialog={TerminalSwapTradeReviewDialog}
            size="lg"
          />
        </div>
        <p className="text-[13px] leading-5 text-muted-foreground">
          <span className="font-semibold">Slippage</span>
          {': '}
          {settings(
            <button
              type="button"
              aria-label={`Slippage tolerance: ${slippageLabel}`}
              className="rounded underline underline-offset-2 hover:text-primary"
            >
              {slippageLabel}
            </button>,
          )}
        </p>
      </div>
    </div>
  )
}
