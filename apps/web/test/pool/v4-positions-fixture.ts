import {
  EvmChainId,
  EvmNative,
  EvmToken,
  SUSHISWAP_V4_CL_POOL_MANAGER,
  SUSHISWAP_V4_CL_POSITION_MANAGER,
  SushiSwapV3ChainIds,
  sushiSwapV4CLPoolManagerAbi_getFeeGrowthGlobals,
  sushiSwapV4CLPoolManagerAbi_getLiquidity,
  sushiSwapV4CLPoolManagerAbi_getPoolTickInfo,
  sushiSwapV4CLPoolManagerAbi_getPosition,
  sushiSwapV4CLPoolManagerAbi_getSlot0,
  sushiSwapV4CLPoolManagerAbi_poolIdToPoolKey,
  sushiSwapV4CLPositionManagerAbi_ownerOf,
  sushiSwapV4CLPositionManagerAbi_positions,
} from 'sushi/evm'
import {
  decodeFunctionData,
  encodeFunctionResult,
  type Hex,
  isHex,
  multicall3Abi,
  toFunctionSelector,
  zeroAddress,
} from 'viem'
import * as z from 'zod'
import {
  computeSushiSwapV4PoolId,
  getSushiSwapV4PoolKey,
} from '../../src/lib/pool/v4/sdk'
import { graphRequest } from '../api-mocks'
import { account } from '../fork'
import type { NetworkMocks } from '../intercept-anvil'

const chainId = EvmChainId.ROBINHOOD
const native = EvmNative.fromChainId(chainId)
const token = new EvmToken({
  chainId,
  address: '0x0000000000000000000000000000000000004242',
  name: 'Test V4 Token',
  symbol: 'TV4',
  decimals: 18,
})
const currency0 = {
  address: zeroAddress,
  name: native.name ?? 'Native',
  symbol: native.symbol ?? 'ETH',
  decimals: native.decimals,
}
const currency1 = {
  address: token.address,
  name: 'Test V4 Token',
  symbol: 'TV4',
  decimals: token.decimals,
}
const poolManager = SUSHISWAP_V4_CL_POOL_MANAGER[chainId]
const positionManager = SUSHISWAP_V4_CL_POSITION_MANAGER[chainId]
const poolKey = getSushiSwapV4PoolKey({
  currencyA: native,
  currencyB: token,
  poolManager,
  fee: 3000,
  tickSpacing: 60,
})
const poolId = computeSushiSwapV4PoolId(poolKey)
const liquidity = 10n ** 18n
const feeAmount0 = liquidity / 8n
const feeAmount1 = (liquidity * 5n) / 2n
const q128 = 2n ** 128n
const tickLower = -60
const tickUpper = 60
const owner = account.address

export const v4PositionsFixture = { poolId, openId: '901', closedId: '902' }

function indexedPosition(tokenId: string, closed: boolean) {
  return {
    id: `${chainId}:${tokenId}`,
    owner,
    tickLower,
    tickUpper,
    liquidity: closed ? '0' : liquidity.toString(),
    amount0: closed ? '0' : '1000000000000000',
    amount1: closed ? '0' : '1000000000000000',
    amountUsd: closed ? 0 : 125,
    inRange: !closed,
    createdAt: 1_700_000_000,
    token: { positionManager, tokenId, holder: owner },
    pendingFees: {
      amount0: closed ? '0' : feeAmount0.toString(),
      amount1: closed ? '0' : feeAmount1.toString(),
    },
    pool: {
      key: `${chainId}:${poolManager}:${poolId}`,
      token0: currency0,
      token1: currency1,
      protocolPoolId: poolId,
      manager: poolManager,
      hooks: poolKey.hooks,
      parameters: poolKey.parameters,
      tickSpacing: 60,
      fee: { __typename: 'TerminalStaticFee', rate: poolKey.fee },
    },
  }
}

const v4Pool = {
  id: `${chainId}:${poolId}`,
  chainId,
  address: poolId,
  name: `${currency0.symbol}/${currency1.symbol}`,
  swapFee: 0.003,
  isDynamicFee: false,
  token0: currency0,
  token1: currency1,
  reserve0: '1000000000000000000',
  reserve1: '1000000000000000000',
  reserve0USD: 100,
  reserve1USD: 100,
  liquidityUSD: 200,
  token0PriceUSD: 100,
  token1PriceUSD: 100,
  volumeUSD1d: 0,
  feeUSD1d: 0,
  txCount1d: 0,
  feeApr1d: 0,
  totalApr1d: 0,
  volumeUSD1dChange: 0,
  feeUSD1dChange: 0,
  txCount1dChange: 0,
  liquidityUSD1dChange: 0,
  incentiveApr: 0,
  isIncentivized: false,
  wasIncentivized: false,
  hadSmartPool: false,
  hasSmartPool: false,
  vaults: [],
}

const slot0Abi = sushiSwapV4CLPoolManagerAbi_getSlot0
const poolKeyAbi = sushiSwapV4CLPoolManagerAbi_poolIdToPoolKey
const liquidityAbi = [sushiSwapV4CLPoolManagerAbi_getLiquidity[1]] as const
const positionsAbi = sushiSwapV4CLPositionManagerAbi_positions
const ownerAbi = sushiSwapV4CLPositionManagerAbi_ownerOf
const feeGrowthAbi = sushiSwapV4CLPoolManagerAbi_getFeeGrowthGlobals
const accruedPositionAbi = sushiSwapV4CLPoolManagerAbi_getPosition
const tickInfoAbi = sushiSwapV4CLPoolManagerAbi_getPoolTickInfo

const positionReads: Record<string, Hex> = {
  [toFunctionSelector(slot0Abi[0])]: encodeFunctionResult({
    abi: slot0Abi,
    result: [2n ** 96n, 0, 0, poolKey.fee],
  }),
  [toFunctionSelector(poolKeyAbi[0])]: encodeFunctionResult({
    abi: poolKeyAbi,
    result: [
      poolKey.currency0,
      poolKey.currency1,
      poolKey.hooks,
      poolKey.poolManager,
      poolKey.fee,
      poolKey.parameters,
    ],
  }),
  [toFunctionSelector(liquidityAbi[0])]: encodeFunctionResult({
    abi: liquidityAbi,
    result: liquidity,
  }),
  [toFunctionSelector(positionsAbi[0])]: encodeFunctionResult({
    abi: positionsAbi,
    result: [poolKey, tickLower, tickUpper, liquidity, 0n, 0n, zeroAddress],
  }),
  [toFunctionSelector(ownerAbi[0])]: encodeFunctionResult({
    abi: ownerAbi,
    result: owner,
  }),
  [toFunctionSelector(feeGrowthAbi[0])]: encodeFunctionResult({
    abi: feeGrowthAbi,
    result: [q128 / 8n, (q128 * 5n) / 2n],
  }),
  [toFunctionSelector(accruedPositionAbi[0])]: encodeFunctionResult({
    abi: accruedPositionAbi,
    result: {
      liquidity,
      feeGrowthInside0LastX128: 0n,
      feeGrowthInside1LastX128: 0n,
    },
  }),
  [toFunctionSelector(tickInfoAbi[0])]: encodeFunctionResult({
    abi: tickInfoAbi,
    result: {
      liquidityGross: liquidity,
      liquidityNet: liquidity,
      feeGrowthOutside0X128: 0n,
      feeGrowthOutside1X128: 0n,
    },
  }),
}

const rpcCall = z.object({
  id: z.union([z.string(), z.number()]),
  method: z.literal('eth_call'),
  params: z.tuple([z.object({ data: z.custom<Hex>(isHex) })], z.unknown()),
})

function readPosition(data: Hex): Hex | undefined {
  const selector = data.slice(0, 10)
  if (selector !== toFunctionSelector('aggregate3((address,bool,bytes)[])')) {
    return positionReads[selector]
  }

  const decoded = decodeFunctionData({ abi: multicall3Abi, data })
  if (decoded.functionName !== 'aggregate3') return undefined
  const returnData = decoded.args[0].map(({ callData }) =>
    readPosition(callData),
  )
  if (returnData.every((data) => data === undefined)) return undefined

  return encodeFunctionResult({
    abi: multicall3Abi,
    functionName: 'aggregate3',
    result: returnData.map((data) => ({
      success: data !== undefined,
      returnData: data ?? '0x',
    })),
  })
}

export function mockV4Positions(mocks: NetworkMocks): void {
  mocks.add(async (request) => {
    const { pathname } = new URL(request.url)
    if (SushiSwapV3ChainIds.some((id) => pathname === `/price/v1/${id}`)) {
      return request.headers.get('accept')?.includes('application/octet-stream')
        ? new Response(new Uint8Array(), {
            headers: {
              'Content-Type': 'application/octet-stream',
              'Last-Updated': '0',
            },
          })
        : Response.json({})
    }
    if (pathname !== '/api/graphql') return
    const { operationName, variables } = graphRequest.parse(
      await request.json(),
    )
    if (operationName === 'V4Positions') {
      return Response.json({
        data: {
          terminal: {
            positions: {
              nodes:
                variables.holder === owner.toLowerCase() ||
                variables.holder === owner
                  ? [
                      indexedPosition(v4PositionsFixture.openId, false),
                      indexedPosition(v4PositionsFixture.closedId, true),
                    ]
                  : [],
              endCursor: null,
              hasMore: false,
            },
          },
        },
      })
    }
    if (operationName === 'V4Pool' && variables.poolId === poolId) {
      return Response.json({ data: { v4Pool } })
    }
    if (operationName === 'V4PoolPriceHistory') {
      return Response.json({
        data: {
          terminal: {
            candles: { nodes: [], hasMore: false, endCursor: null },
            opening: { nodes: [] },
          },
        },
      })
    }
  })

  mocks.addRpc(async (request) => {
    if (new URL(request.url).searchParams.get('chainId') !== String(chainId))
      return
    const parsed = rpcCall.safeParse(await request.json())
    if (!parsed.success) return
    const result = readPosition(parsed.data.params[0].data)
    if (!result) return
    return Response.json({ jsonrpc: '2.0', id: parsed.data.id, result })
  })
}
