import type {
  TerminalDefinition,
  TerminalDiscoverPools,
} from '@sushiswap/graph-client/data-api'

type PoolProtocol = Pick<TerminalDefinition, '__typename' | 'dex'>

const dexNames: Record<string, string> = {
  sushi: 'SushiSwap',
  uniswap: 'Uniswap',
}

/** Version from the pool's contract family; Sushi V4 runs on the Infinity design. */
function version({ __typename, dex }: PoolProtocol): string | undefined {
  switch (__typename) {
    case 'TerminalUniswapV3Pool':
      return 'V3'
    case 'TerminalUniswapV4Pool':
      return 'V4'
    case 'TerminalPancakeSwapInfinityPool':
      return dex === 'sushi' ? 'V4' : 'Infinity'
    default:
      return undefined
  }
}

/** Human-readable venue, e.g. `Uniswap V3`. */
export function protocolLabel(pool: PoolProtocol): string {
  const name = pool.dex ? (dexNames[pool.dex] ?? pool.dex) : 'Unknown DEX'
  const suffix = version(pool)
  return suffix ? `${name} ${suffix}` : name
}

/** LP fee as a percentage; hook-managed pools report no fixed rate. */
export function poolFeeLabel(
  pool: TerminalDiscoverPools['nodes'][number]['pool'],
): string {
  return 'hook' in pool && pool.hook?.capabilities.includes('SET_SWAP_FEE')
    ? 'Dynamic fee'
    : `${pool.fee / 10_000}%`
}
