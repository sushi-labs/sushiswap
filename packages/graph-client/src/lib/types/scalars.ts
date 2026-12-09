import type { BladeChainId } from 'src/subgraphs/data-api/types/BladeChainId.js'
import type { PoolChainId } from 'src/subgraphs/data-api/types/PoolChainId.js'
import type { SmartPoolChainId } from 'src/subgraphs/data-api/types/SmartPoolChainId.js'
import type { SushiSwapChainId } from 'src/subgraphs/data-api/types/SushiSwapChainId.js'
import type { SushiSwapV4ChainId } from 'src/subgraphs/data-api/types/SushiSwapV4ChainId.js'
import type { TokenListChainId } from 'src/subgraphs/data-api/types/TokenListChainId.js'
import type { TrendingTokensChainId } from 'src/subgraphs/data-api/types/TrendingTokensChainId.js'
import type { ChainId } from 'sushi'
import type {
  EvmAddress,
  EvmChainId,
  LaunchpadV2ChainId,
  SushiSwapV2ChainId,
  SushiSwapV3ChainId,
} from 'sushi/evm'
import type { StellarAccountAddress } from 'sushi/stellar'

type JSONValue = string | number | boolean | null | JSONArray | JSONObject

export interface JSONObject {
  [key: string]: JSONValue
}

interface JSONArray extends Array<JSONValue> {}

export type Scalars = {
  EvmAddress: EvmAddress
  PortfolioChainId: ChainId
  PortfolioTokenId: string
  StellarAccountAddress: StellarAccountAddress

  BigInt: string
  BigDecimal: string
  Base64: string
  Bytes: `0x${string}`
  DateTime: string
  JSON: JSONObject

  ChainId: ChainId

  SushiSwapChainId: SushiSwapChainId
  SushiSwapV2ChainId: SushiSwapV2ChainId
  SushiSwapV3ChainId: SushiSwapV3ChainId
  SushiSwapV4ChainId: SushiSwapV4ChainId

  BladeChainId: BladeChainId

  PoolChainId: PoolChainId
  SmartPoolChainId: SmartPoolChainId

  TokenListChainId: TokenListChainId
  TrendingTokensChainId: TrendingTokensChainId
  LaunchpadChainId: LaunchpadV2ChainId
  TerminalChainId: EvmChainId
  TerminalPoolKey: string
  TerminalPositionId: string
}
