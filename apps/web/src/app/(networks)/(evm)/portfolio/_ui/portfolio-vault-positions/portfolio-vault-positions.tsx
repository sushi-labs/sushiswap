'use client'

import { ChevronRightIcon } from '@heroicons/react/24/outline'
import { Button, Card, Chip, SkeletonBox } from '@sushiswap/ui'
import type { ReactElement } from 'react'
import { useFiatCurrency } from 'src/lib/fiat-currency/fiat-currency-context'
import { useRobinhoodStockTokens } from 'src/lib/robinhood/use-robinhood-stock-tokens'
import { useMultiChainSteerVaultPositions } from 'src/lib/steer/hooks/use-multi-chain-steer-vault-positions'
import type { EvmAddress } from 'sushi/evm'
import { isRobinhoodVault } from '~evm/[chainId]/vaults/_lib/vaults'
import { VaultPosition } from './vault-position'

const PREVIEW_SIZE = 3

interface PortfolioVaultPositionsProps {
  account: EvmAddress | undefined
  showAll?: boolean
  onViewAll?: () => void
}

export function PortfolioVaultPositions({
  account,
  showAll,
  onViewAll,
}: PortfolioVaultPositionsProps): ReactElement {
  return (
    <Card variant="outline" className="p-4 sm:p-6">
      {account ? (
        <ConnectedVaultPositions
          account={account}
          showAll={showAll}
          onViewAll={onViewAll}
        />
      ) : (
        <>
          <h2 className="text-lg font-medium">Vault positions</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            Connect an EVM wallet to view your vault positions.
          </p>
        </>
      )}
    </Card>
  )
}

function ConnectedVaultPositions({
  account,
  showAll,
  onViewAll,
}: Omit<PortfolioVaultPositionsProps, 'account'> & {
  account: EvmAddress
}): ReactElement {
  const { formatFiat } = useFiatCurrency()
  const { positions, isLoading, isPricing, isPartial, hasResults } =
    useMultiChainSteerVaultPositions(account)
  const { data: stockTokens } = useRobinhoodStockTokens(
    positions.some(({ vault }) => isRobinhoodVault(vault)),
  )
  const pricedPositions = positions.filter(
    ({ hasCompleteValue }) => hasCompleteValue,
  )
  const hasUnpricedPositions = pricedPositions.length < positions.length
  const totalUSD = pricedPositions.reduce(
    (total, position) => total + position.totalAmountUSD,
    0,
  )
  const sortedPositions = positions
    .slice()
    .sort(
      (a, b) =>
        Number(b.hasCompleteValue) - Number(a.hasCompleteValue) ||
        b.totalAmountUSD - a.totalAmountUSD,
    )
  const visiblePositions = showAll
    ? sortedPositions
    : sortedPositions.slice(0, PREVIEW_SIZE)

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-medium">Vault positions</h2>
          {!isLoading && hasResults && (
            <Chip
              variant="muted"
              className="!rounded-full !px-2 text-muted-foreground"
            >
              {positions.length}
            </Chip>
          )}
        </div>
      </div>
      {isLoading ? (
        <div
          className="mt-2 space-y-4"
          role="status"
          aria-label="Loading vault positions"
        >
          <SkeletonBox className="h-10 w-32" />
          {!visiblePositions.length && (
            <>
              <SkeletonBox className="h-12 w-full" />
              <SkeletonBox className="h-12 w-full" />
              <SkeletonBox className="h-12 w-full" />
            </>
          )}
        </div>
      ) : (
        <>
          {isPricing ? (
            <SkeletonBox className="mt-1 h-10 w-32" />
          ) : (
            (pricedPositions.length > 0 ||
              (hasResults && !isPartial && !hasUnpricedPositions)) && (
              <p className="mt-1 break-words text-3xl font-medium tracking-tight sm:text-[2.5rem] sm:leading-tight">
                {formatFiat(totalUSD)}
              </p>
            )
          )}
          {isPartial && hasResults && (
            <p className="mt-2 text-xs text-muted-foreground">
              Some vault positions couldn’t be loaded.
            </p>
          )}
          {!isPricing && hasUnpricedPositions && (
            <p className="mt-2 text-xs text-muted-foreground">
              Some vault values are unavailable.
            </p>
          )}
        </>
      )}
      {visiblePositions.length ? (
        <ul className="mt-4 divide-y divide-accent">
          {visiblePositions.map((position) => (
            <VaultPosition
              key={position.id}
              position={position}
              stockTokens={stockTokens}
            />
          ))}
        </ul>
      ) : (
        !isLoading && (
          <p className="mt-3 text-sm text-muted-foreground">
            {hasResults
              ? 'No vault positions found.'
              : 'Vault positions are unavailable.'}
          </p>
        )
      )}
      {!isLoading &&
        onViewAll &&
        !showAll &&
        positions.length > PREVIEW_SIZE && (
          <div className="mt-1 flex justify-center">
            <Button variant="ghost" size="sm" type="button" onClick={onViewAll}>
              View all {positions.length} positions
              <ChevronRightIcon aria-hidden="true" className="size-3.5" />
            </Button>
          </div>
        )}
    </>
  )
}
