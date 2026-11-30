import type { VaultV1 } from '@sushiswap/graph-client/data-api'
import { EvmChainId, getEvmChainById } from 'sushi/evm'
import { formatUnits } from 'viem'
import * as z from 'zod'

const STEER_SUBGRAPH_BASE_URL =
  'https://api.subgraph.ormilabs.com/api/public/803c8c8c-be12-4188-8523-b9853e23051d/subgraphs'
const STEER_SUBGRAPHS: Partial<Record<VaultV1['chainId'], string>> = {
  [EvmChainId.ETHEREUM]: 'steer-protocol-mainnet/prod/gn',
  [EvmChainId.BASE]: 'steer-protocol-base/master-v4-metadata-20261030/gn',
}

const SNAPSHOT_PAGE_SIZE = 1000
const MAX_SNAPSHOT_PAGES = 5
const PRICE_BATCH_SIZE = 100
const MAX_CONCURRENT_PRICE_REQUESTS = 4
const HISTORY_TIMEOUT_MS = 12_000
const SECONDS_PER_DAY = 86_400
const PRICE_WINDOW_SECONDS = 3 * 3600

const snapshotQuery = `
  query VaultTvlSnapshots($vaultAddress: String!, $before: String!, $first: Int!) {
    vaultSnapshots(
      first: $first
      orderBy: timestamp
      orderDirection: desc
      where: {vaultAddress: $vaultAddress, timestamp_lt: $before}
    ) {
      vaultAddress { id }
      timestamp
      totalAmount0
      totalAmount1
    }
  }
`

const rawAmountSchema = z.string().regex(/^\d+$/)
const snapshotSchema = z.object({
  vaultAddress: z.object({ id: z.string() }),
  timestamp: z
    .union([z.number(), rawAmountSchema])
    .transform(Number)
    .pipe(z.number().int().positive()),
  totalAmount0: rawAmountSchema,
  totalAmount1: rawAmountSchema,
})
const snapshotResponseSchema = z.object({
  data: z.object({ vaultSnapshots: z.array(z.unknown()) }),
})
const priceSchema = z.object({
  timestamp: z.number().int().positive(),
  price: z.number().positive().finite(),
})
const priceResponseSchema = z.object({
  coins: z.record(z.string(), z.object({ prices: z.array(priceSchema) })),
})

type Snapshot = z.infer<typeof snapshotSchema>
type HistoricalPrice = z.infer<typeof priceSchema>
type Token = Pick<VaultV1['token0'], 'address' | 'decimals'>

export type VaultTvlInput = Pick<VaultV1, 'address' | 'chainId'> & {
  token0: Token
  token1: Token
}

async function getDailySnapshots(
  url: string,
  vaultAddress: string,
  signal: AbortSignal,
): Promise<Snapshot[]> {
  const snapshotsByDay = new Map<number, Snapshot>()
  let before = Math.floor(Date.now() / 1000) + 1

  for (let page = 0; page < MAX_SNAPSHOT_PAGES; page++) {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: snapshotQuery,
        variables: {
          vaultAddress,
          before: String(before),
          first: SNAPSHOT_PAGE_SIZE,
        },
      }),
      signal,
    })
    if (!response.ok) {
      throw new Error(`Steer vault snapshots returned HTTP ${response.status}`)
    }

    const { data } = snapshotResponseSchema.parse(await response.json())
    let oldest = before

    for (const item of data.vaultSnapshots) {
      const parsed = snapshotSchema.safeParse(item)
      if (!parsed.success) continue

      const snapshot = parsed.data
      if (
        snapshot.vaultAddress.id.toLowerCase() !== vaultAddress ||
        snapshot.timestamp >= before
      ) {
        continue
      }

      oldest = Math.min(oldest, snapshot.timestamp)
      const day = Math.floor(snapshot.timestamp / SECONDS_PER_DAY)
      const previous = snapshotsByDay.get(day)
      if (!previous || snapshot.timestamp > previous.timestamp) {
        snapshotsByDay.set(day, snapshot)
      }
    }

    if (data.vaultSnapshots.length < SNAPSHOT_PAGE_SIZE || oldest === before)
      break
    before = oldest
  }

  return [...snapshotsByDay.values()].sort((a, b) => a.timestamp - b.timestamp)
}

function getClosestPrice(
  timestamp: number,
  prices: HistoricalPrice[],
): number | undefined {
  let closestDistance = PRICE_WINDOW_SECONDS + 1
  let closestPrice: number | undefined

  for (const price of prices) {
    const distance = Math.abs(price.timestamp - timestamp)
    if (distance < closestDistance) {
      closestDistance = distance
      closestPrice = price.price
    }
  }

  return closestPrice
}

async function priceSnapshotBatch({
  vault,
  snapshots,
  signal,
}: {
  vault: VaultTvlInput
  snapshots: Snapshot[]
  signal: AbortSignal
}): Promise<[timestamp: number, tvlUsd: number][]> {
  const chain = getEvmChainById(vault.chainId).key
  const token0Key = `${chain}:${vault.token0.address.toLowerCase()}`
  const token1Key = `${chain}:${vault.token1.address.toLowerCase()}`
  const timestamps = snapshots.map(({ timestamp }) => timestamp)
  const url = new URL('https://coins.llama.fi/batchHistorical')
  url.searchParams.set(
    'coins',
    JSON.stringify({ [token0Key]: timestamps, [token1Key]: timestamps }),
  )
  url.searchParams.set('searchWidth', '3h')

  const response = await fetch(url, { signal })
  if (!response.ok) {
    throw new Error(`Historical token prices returned HTTP ${response.status}`)
  }
  const { coins } = priceResponseSchema.parse(await response.json())
  const prices0 = coins[token0Key]?.prices ?? []
  const prices1 = coins[token1Key]?.prices ?? []

  return snapshots.flatMap(({ timestamp, totalAmount0, totalAmount1 }) => {
    const amount0 = Number(
      formatUnits(BigInt(totalAmount0), vault.token0.decimals),
    )
    const amount1 = Number(
      formatUnits(BigInt(totalAmount1), vault.token1.decimals),
    )
    const usd0 =
      amount0 === 0 ? 0 : amount0 * (getClosestPrice(timestamp, prices0) ?? NaN)
    const usd1 =
      amount1 === 0 ? 0 : amount1 * (getClosestPrice(timestamp, prices1) ?? NaN)
    const tvl = usd0 + usd1
    return Number.isFinite(tvl) ? [[timestamp * 1000, tvl]] : []
  })
}

export async function getSteerVaultTvlTimeseries({
  vault,
}: {
  vault: VaultTvlInput
}): Promise<[timestamp: number, tvlUsd: number][]> {
  const subgraph = STEER_SUBGRAPHS[vault.chainId]
  if (!subgraph) return []

  const signal = AbortSignal.timeout(HISTORY_TIMEOUT_MS)
  const snapshots = await getDailySnapshots(
    `${STEER_SUBGRAPH_BASE_URL}/${subgraph}`,
    vault.address.toLowerCase(),
    signal,
  )
  const batches: Snapshot[][] = []
  for (let offset = 0; offset < snapshots.length; offset += PRICE_BATCH_SIZE) {
    batches.push(snapshots.slice(offset, offset + PRICE_BATCH_SIZE))
  }

  const history: [number, number][] = []
  let pricedAnyBatch = false
  for (
    let offset = 0;
    offset < batches.length;
    offset += MAX_CONCURRENT_PRICE_REQUESTS
  ) {
    const results = await Promise.allSettled(
      batches
        .slice(offset, offset + MAX_CONCURRENT_PRICE_REQUESTS)
        .map((snapshots) => priceSnapshotBatch({ vault, snapshots, signal })),
    )
    for (const result of results) {
      if (result.status === 'fulfilled') {
        pricedAnyBatch = true
        history.push(...result.value)
      }
    }
  }

  if (batches.length > 0 && !pricedAnyBatch) {
    throw new Error('Historical token prices are unavailable')
  }

  return history
}
