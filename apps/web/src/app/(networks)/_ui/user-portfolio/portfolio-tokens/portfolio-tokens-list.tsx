import { PaperAirplaneIcon } from '@heroicons/react/24/outline'
import type { PortfolioWalletToken } from '@sushiswap/graph-client/data-api'
import {
  Currency,
  classNames,
  FormattedNumber,
  IconButton,
} from '@sushiswap/ui'
import React, { type ReactElement, useCallback, useState } from 'react'
import { evmCurrencyFromToken } from 'src/lib/currency-from-chain-id'
import { useWallets } from 'src/lib/wallet/hooks/use-wallets'
import { formatPercent, formatUSD, getChainById, getNativeAddress } from 'sushi'
import { isEvmAddress, isEvmChainId } from 'sushi/evm'
import {
  isStellarChainId,
  isStellarContractAddress,
  StellarToken,
} from 'sushi/stellar'
import {
  isSvmAddress,
  isSvmChainId,
  type SvmChainId,
  SvmNative,
  SvmToken,
} from 'sushi/svm'
import { formatUnits } from 'viem'
import { BalanceProvider } from '~evm/_common/ui/balance-provider/balance-provider'
import { PortfolioInfoRow } from '../portfolio-info-row'
import { getTokenParams } from './get-token-params'
import { SendTokenDialog } from './send-token-dialog'

const getCurrency = (token: PortfolioWalletToken) => {
  if (isEvmChainId(token.chainId) && isEvmAddress(token.address)) {
    return evmCurrencyFromToken(token.chainId, {
      ...token,
      address: token.address,
    })
  } else if (isSvmChainId(token.chainId) && isSvmAddress(token.address)) {
    if (token.address === getNativeAddress(token.chainId)) {
      return SvmNative.fromChainId(token.chainId as SvmChainId)
    }

    return new SvmToken({
      chainId: token.chainId,
      address: token.address,
      decimals: token.decimals,
      symbol: token.symbol,
      name: token.name,
    })
  } else if (
    isStellarChainId(token.chainId) &&
    isStellarContractAddress(token.address)
  ) {
    return new StellarToken({
      chainId: token.chainId,
      address: token.address,
      decimals: token.decimals,
      symbol: token.symbol,
      name: token.name,
    })
  }
}

type PortfolioCurrency = NonNullable<ReturnType<typeof getCurrency>>

interface PortfolioTokensListProps {
  tokens: PortfolioWalletToken[]
  onNavigate?: () => void
  onTransferConfirmed?: () => Promise<void>
}

export function PortfolioTokensList({
  tokens,
  onNavigate,
  onTransferConfirmed,
}: PortfolioTokensListProps): ReactElement {
  return onTransferConfirmed ? (
    <TransferablePortfolioTokens
      tokens={tokens}
      onNavigate={onNavigate}
      onTransferConfirmed={onTransferConfirmed}
    />
  ) : (
    <PortfolioTokenRows tokens={tokens} />
  )
}

function TransferablePortfolioTokens({
  tokens,
  onNavigate,
  onTransferConfirmed,
}: Omit<PortfolioTokensListProps, 'onTransferConfirmed'> & {
  onTransferConfirmed(): Promise<void>
}): ReactElement {
  const wallets = useWallets()
  const [selectedCurrency, setSelectedCurrency] =
    useState<PortfolioCurrency | null>(null)
  const handleDialogOpenChange = useCallback((nextOpen: boolean) => {
    if (!nextOpen) setSelectedCurrency(null)
  }, [])

  function getSendAction(
    currency: PortfolioCurrency,
  ): (() => void) | undefined {
    const canSend =
      (isEvmChainId(currency.chainId) && wallets.evm?.account) ||
      (isSvmChainId(currency.chainId) && wallets.svm?.account) ||
      (isStellarChainId(currency.chainId) && wallets.stellar?.account)
    return canSend ? () => setSelectedCurrency(currency) : undefined
  }

  return (
    <>
      <PortfolioTokenRows
        tokens={tokens}
        getSendAction={getSendAction}
        onNavigate={onNavigate}
      />
      {selectedCurrency ? (
        <BalanceProvider>
          <SendTokenDialog
            currency={selectedCurrency}
            open
            onOpenChange={handleDialogOpenChange}
            onTransferConfirmed={onTransferConfirmed}
          />
        </BalanceProvider>
      ) : null}
    </>
  )
}

function PortfolioTokenRows({
  tokens,
  onNavigate,
  getSendAction,
}: Pick<PortfolioTokensListProps, 'tokens' | 'onNavigate'> & {
  getSendAction?: (currency: PortfolioCurrency) => (() => void) | undefined
}): ReactElement {
  return (
    <div className="cursor-default">
      {tokens.map((token) => {
        const currency = getCurrency(token)
        if (!currency) return null
        const onSend = getSendAction?.(currency)
        const priceChange = token.price24hChange
        const url = onNavigate
          ? `/${getChainById(token.chainId).key}/swap?${getTokenParams(token, currency.type === 'native')}`
          : undefined

        return (
          <PortfolioInfoRow
            chainId={token.chainId}
            key={`${token.chainId}:${token.address}`}
            href={url}
            onClick={onNavigate}
            icon={<Currency.Icon currency={currency} width={28} height={28} />}
            leftContent={
              <React.Fragment>
                <div className="text-sm font-medium overflow-hidden overflow-ellipsis max-w-[120px]">
                  {token.name ?? token.symbol}
                </div>
                <div className="text-xs text-muted-foreground overflow-hidden overflow-ellipsis">
                  <FormattedNumber
                    number={formatUnits(BigInt(token.balance), token.decimals)}
                  />{' '}
                  {token.symbol}
                </div>
              </React.Fragment>
            }
            rightContent={
              <div className="flex items-center justify-end gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-medium overflow-hidden overflow-ellipsis">
                    {token.amountUSD === null
                      ? '—'
                      : formatUSD(token.amountUSD)}
                  </div>
                  {priceChange !== null && (
                    <div
                      className={classNames(
                        'text-xs',
                        priceChange > 0
                          ? 'text-green'
                          : priceChange < 0
                            ? 'text-red'
                            : 'text-muted-foreground',
                      )}
                    >
                      {`${priceChange > 0 ? '+' : ''}${formatPercent(priceChange)}`}
                    </div>
                  )}
                </div>
                {onSend ? (
                  <IconButton
                    size="xs"
                    variant="ghost"
                    icon={PaperAirplaneIcon}
                    onClick={(e) => {
                      e.stopPropagation()
                      e.preventDefault()
                      onSend()
                    }}
                    description={`Send ${currency.symbol ?? 'token'}`}
                    name={`Send ${currency.symbol ?? 'token'}`}
                  />
                ) : null}
              </div>
            }
          />
        )
      })}
    </div>
  )
}
