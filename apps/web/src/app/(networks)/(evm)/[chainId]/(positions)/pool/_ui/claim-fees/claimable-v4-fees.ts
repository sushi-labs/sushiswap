import type {
  SushiSwapV4ChainId,
  V4Position,
} from '@sushiswap/graph-client/data-api'
import type { V4ClaimPosition } from 'src/lib/pool/v4/use-v4-claim-fees'
import { getV4PositionCurrencies } from 'src/lib/pool/v4/v4-position-rows'
import { Amount } from 'sushi'
import type { EvmAddress, EvmCurrency } from 'sushi/evm'

export interface ClaimableV4Fees {
  protocol: 'v4'
  chainId: SushiSwapV4ChainId
  owner: EvmAddress
  positions: V4ClaimPosition[]
  feeAmounts: Record<string, Amount<EvmCurrency>>
  feeAmountsUSD: Record<string, number>
  totalFeesUSD: number | null
}

export interface V4FeeSummary {
  claim?: ClaimableV4Fees
  totalFeesUSD: number | null
  hasIncompleteFees: boolean
}

export function getV4FeeSummary({
  chainId,
  owner,
  positions,
  getPrice,
}: {
  chainId: SushiSwapV4ChainId | undefined
  owner: EvmAddress | undefined
  positions: readonly V4Position[] | undefined
  getPrice: ((address: EvmAddress) => number | undefined) | undefined
}): V4FeeSummary {
  if (!chainId || !owner || !positions) {
    return { totalFeesUSD: 0, hasIncompleteFees: false }
  }

  const claimPositions: ClaimableV4Fees['positions'] = []
  const readTokenIds = new Set<bigint>()
  const unreadTokenIds = new Set<bigint>()
  const feeAmounts: ClaimableV4Fees['feeAmounts'] = {}

  function addFee(currency: EvmCurrency, value: bigint): void {
    if (value <= 0n) return
    const amount = new Amount(currency, value)
    feeAmounts[currency.id] = feeAmounts[currency.id]?.add(amount) ?? amount
  }

  for (const position of positions) {
    const { pendingFees, tokenId } = position
    if (readTokenIds.has(tokenId)) continue
    if (!pendingFees) {
      unreadTokenIds.add(tokenId)
      continue
    }
    readTokenIds.add(tokenId)
    unreadTokenIds.delete(tokenId)
    if (pendingFees.amount0 <= 0n && pendingFees.amount1 <= 0n) continue

    const [token0, token1] = getV4PositionCurrencies(position)
    addFee(token0, pendingFees.amount0)
    addFee(token1, pendingFees.amount1)
    claimPositions.push({ tokenId, poolId: position.pool.poolId })
  }
  const hasIncompleteFees = unreadTokenIds.size > 0
  if (claimPositions.length === 0) {
    return { totalFeesUSD: hasIncompleteFees ? null : 0, hasIncompleteFees }
  }

  const feeAmountsUSD: ClaimableV4Fees['feeAmountsUSD'] = {}
  let totalFeesUSD: number | null = 0
  for (const [id, amount] of Object.entries(feeAmounts)) {
    const price = getPrice?.(amount.currency.wrap().address)
    if (price === undefined) {
      totalFeesUSD = null
      continue
    }
    const value = Number(amount.toString()) * price
    feeAmountsUSD[id] = value
    if (totalFeesUSD !== null) totalFeesUSD += value
  }

  return {
    claim: {
      protocol: 'v4',
      chainId,
      owner,
      positions: claimPositions,
      feeAmounts,
      feeAmountsUSD,
      totalFeesUSD,
    },
    totalFeesUSD: hasIncompleteFees ? null : totalFeesUSD,
    hasIncompleteFees,
  }
}
