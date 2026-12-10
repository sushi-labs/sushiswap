'use client'

import {
  Button,
  DataTableVirtual,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Message,
  MobileTable,
  useBreakpoint,
} from '@sushiswap/ui'
import type { ColumnDef, Row, TableState } from '@tanstack/react-table'
import {
  Fragment,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  DialogProvider,
  DialogType,
  useDialog,
} from 'src/lib/transaction-dialog'
import { useConcentratedLiquidityPositions } from 'src/lib/wagmi/hooks/positions/hooks/use-concentrated-liquidity-positions'
import type { ConcentratedLiquidityPositionWithV3Pool } from 'src/lib/wagmi/hooks/positions/types'
import { Amount } from 'sushi'
import {
  type EvmAddress,
  type EvmCurrency,
  type SushiSwapV3ChainId,
  SushiSwapV3ChainIds,
} from 'sushi/evm'
import { useConnection } from 'wagmi'
import { useMultiChainPrices } from '~evm/_common/ui/price-provider/price-provider/use-multi-chain-prices'
import { ConcentratedLiquidityCollectAllDialogContent } from '~evm/_ui/concentrated-liquidity-collect-all-dialog'
import { V4ClaimFeesDialogContent } from '~evm/[chainId]/pool/_ui/v4-claim-fees-dialog'
import { ClaimableFeesActionCell } from './claimable-fees-action-cell'
import { ClaimableFeesAmountCell } from './claimable-fees-amount-cell'
import { ClaimableFeesChainCell } from './claimable-fees-chain-cell'
import type { ClaimableV4Fees, V4FeeSummary } from './claimable-v4-fees'
import {
  createFeesActionColumn,
  createFeesChainColumn,
  FEES_AMOUNT_COLUMN,
} from './columns'

type ClaimableV3Fees = {
  protocol: 'v3'
  chainId: SushiSwapV3ChainId
  feeAmounts: Record<string, Amount<EvmCurrency>>
  feeAmountsUSD: Record<string, number>
  totalFeesUSD: number
  positions: ConcentratedLiquidityPositionWithV3Pool[]
}

export type ClaimableFees = ClaimableV3Fees | ClaimableV4Fees

function getClaimRowKey({ protocol, chainId }: ClaimableFees): string {
  return `${protocol}:${chainId}`
}

function renderMobileRow(
  row: Row<ClaimableFees>,
  onClaim: (claim: ClaimableFees) => void,
  showProtocol: boolean,
): ReactNode {
  return (
    <dl
      key={getClaimRowKey(row.original)}
      className="flex flex-col gap-4 rounded-2xl border border-accent bg-secondary p-4 text-xs"
    >
      <div className="flex flex-col gap-1">
        <dt className="text-muted-foreground">Chain</dt>
        <dd>
          <ClaimableFeesChainCell {...row} showProtocol={showProtocol} />
        </dd>
      </div>
      <div className="flex flex-col gap-1">
        <dt className="text-muted-foreground">Fees Amount</dt>
        <dd>
          <ClaimableFeesAmountCell {...row} />
        </dd>
      </div>
      <div className="flex flex-col gap-1">
        <dt className="text-muted-foreground">Action</dt>
        <dd>
          <ClaimableFeesActionCell {...row} onClaim={onClaim} />
        </dd>
      </div>
    </dl>
  )
}

export function ClaimableFeesDialog({
  v3,
  v4,
}: {
  v3?: {
    positions: readonly ConcentratedLiquidityPositionWithV3Pool[] | undefined
    getPrice: ((address: EvmAddress) => number | undefined) | undefined
    isLoading: boolean
    isError: boolean
  }
  v4?: { summary: V4FeeSummary; isLoading: boolean; isError: boolean }
}): ReactNode {
  const positions = v3?.positions
  const getPrice = v3?.getPrice
  const v4Claim = v4?.summary.claim
  const data = useMemo<ClaimableFees[]>(() => {
    const v3Claims = getV3FeeClaims(positions, (_chainId, address) =>
      getPrice?.(address),
    )
    return v4Claim ? [...v3Claims, v4Claim] : v3Claims
  }, [positions, getPrice, v4Claim])

  return (
    <DialogProvider>
      {v3 || v4 ? (
        <ClaimableFeesList
          data={data}
          isLoading={Boolean(v3?.isLoading || v4?.isLoading)}
          isError={v3?.isError || v4?.isError}
          hasIncompleteFees={v4?.summary.hasIncompleteFees}
          showProtocol={Boolean(v3 && v4)}
        />
      ) : (
        <V3ClaimableFeesDialog />
      )}
    </DialogProvider>
  )
}

function V3ClaimableFeesDialog(): ReactNode {
  const { address } = useConnection()
  const { data: _data, isInitialLoading: isPositionsLoading } =
    useConcentratedLiquidityPositions({
      account: address,
      chainIds: SushiSwapV3ChainIds,
    })

  const { data: prices, isLoading: isPricesLoading } = useMultiChainPrices({
    chainIds: SushiSwapV3ChainIds,
    enabled: Boolean(address),
  })

  const data = useMemo(
    () =>
      getV3FeeClaims(_data, (chainId, address) =>
        prices?.get(chainId)?.get(address),
      ),
    [_data, prices],
  )

  return (
    <ClaimableFeesList
      data={data}
      isLoading={isPositionsLoading || isPricesLoading}
    />
  )
}

function getV3FeeClaims(
  data: readonly ConcentratedLiquidityPositionWithV3Pool[] | undefined,
  getPrice: (
    chainId: SushiSwapV3ChainId,
    address: EvmAddress,
  ) => number | undefined,
): ClaimableV3Fees[] {
  const positionsByChain = new Map<
    SushiSwapV3ChainId,
    ConcentratedLiquidityPositionWithV3Pool[]
  >()
  for (const position of data ?? []) {
    const positions = positionsByChain.get(position.chainId)
    if (positions) positions.push(position)
    else positionsByChain.set(position.chainId, [position])
  }

  const claims: ClaimableV3Fees[] = []
  for (const [chainId, positions] of positionsByChain) {
    const feeAmounts: ClaimableV3Fees['feeAmounts'] = {}

    function addFee(id: string, currency: EvmCurrency, value: bigint): void {
      const amount = new Amount(currency, value)
      feeAmounts[id] = feeAmounts[id]?.add(amount) ?? amount
    }

    for (const position of positions) {
      if (!position.fees) continue
      const [fee0, fee1] = position.fees
      if (fee0 === 0n && fee1 === 0n) continue
      addFee(position.token0.id, position.pool.token0, fee0)
      addFee(position.token1.id, position.pool.token1, fee1)
    }

    if (Object.keys(feeAmounts).length === 0) continue

    const feeAmountsUSD: ClaimableV3Fees['feeAmountsUSD'] = {}
    let totalFeesUSD = 0
    for (const [key, amount] of Object.entries(feeAmounts)) {
      if (amount.eq(0n)) continue
      const price = getPrice(chainId, amount.currency.wrap().address)
      if (price === undefined || !Number.isFinite(price) || price < 0.000001)
        continue
      const amountUSD = Number(amount.toString()) * price
      feeAmountsUSD[key] = amountUSD
      totalFeesUSD += amountUSD
    }

    claims.push({
      protocol: 'v3',
      chainId,
      feeAmounts,
      feeAmountsUSD,
      totalFeesUSD,
      positions,
    })
  }
  return claims
}

function ClaimableFeesList({
  data,
  isLoading,
  isError = false,
  hasIncompleteFees = false,
  showProtocol = false,
}: {
  data: ClaimableFees[]
  isLoading: boolean
  isError?: boolean
  hasIncompleteFees?: boolean
  showProtocol?: boolean
}): ReactNode {
  const { isMd } = useBreakpoint('md')
  const { address, isConnecting } = useConnection()
  const isTableLoading = isConnecting || (isLoading && data.length === 0)
  const hasFeeReadError = isError || hasIncompleteFees
  const feesUnavailable =
    hasFeeReadError && data.length === 0 && !isTableLoading
  const { open: isReviewOpen, setOpen: setReviewOpen } = useDialog(
    DialogType.Review,
  )
  const { open: isConfirmOpen } = useDialog(DialogType.Confirm)
  // A refetch can remove a row before the user closes its confirmation.
  const [selectedClaim, setSelectedClaim] = useState<ClaimableFees>()

  const onClaim = useCallback(
    (claim: ClaimableFees) => {
      setSelectedClaim(claim)
      setReviewOpen(true)
    },
    [setReviewOpen],
  )

  useEffect(() => {
    if (!isReviewOpen && !isConfirmOpen) setSelectedClaim(undefined)
  }, [isReviewOpen, isConfirmOpen])

  const columns = useMemo<ColumnDef<ClaimableFees, unknown>[]>(
    () => [
      createFeesChainColumn(showProtocol),
      FEES_AMOUNT_COLUMN,
      createFeesActionColumn(onClaim),
    ],
    [onClaim, showProtocol],
  )
  const state = useMemo<Partial<TableState>>(
    () => ({
      pagination: { pageIndex: 0, pageSize: Math.max(data.length, 1) },
    }),
    [data.length],
  )

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Claim Fees</Button>
      </DialogTrigger>
      <DialogContent className="md:!max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {hasFeeReadError
              ? 'Claimable Fees'
              : `Claimable Fees (${data.length})`}
          </DialogTitle>
        </DialogHeader>
        {hasFeeReadError && !isTableLoading && (
          <Message variant={feesUnavailable ? 'destructive' : 'warning'}>
            {feesUnavailable
              ? 'Couldn’t load claimable fees.'
              : 'Some position fees are unavailable. You can claim the fees shown below.'}
          </Message>
        )}
        {!feesUnavailable &&
          (isMd ? (
            <DataTableVirtual
              loading={isTableLoading}
              columns={columns}
              data={data}
              rowRenderer={(row, content) => (
                <Fragment key={getClaimRowKey(row.original)}>
                  {content}
                </Fragment>
              )}
              state={state}
              scrollClassName="max-h-[60dvh] scroll border-t-transparent"
              estimateSize={72}
            />
          ) : (
            <MobileTable
              sorting={[]}
              isLoading={isTableLoading}
              isExpandedOverride={true}
              hideExpand={true}
              rowRenderer={(row) => renderMobileRow(row, onClaim, showProtocol)}
              columns={columns}
              data={data}
              scrollClassName="max-h-[60dvh] !min-h-0 overflow-y-auto scroll"
            />
          ))}
        {selectedClaim?.protocol === 'v4' ? (
          <V4ClaimFeesDialogContent
            chainId={selectedClaim.chainId}
            owner={selectedClaim.owner}
            positions={selectedClaim.positions}
            amounts={Object.values(selectedClaim.feeAmounts)}
          />
        ) : selectedClaim ? (
          <ConcentratedLiquidityCollectAllDialogContent
            positions={selectedClaim.positions}
            chainId={selectedClaim.chainId}
            account={address}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
