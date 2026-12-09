import {
  SUSHISWAP_V4_MSG_SENDER,
  SushiSwapV4Action,
  SushiSwapV4ActionsPlanner,
  type SushiSwapV4PoolKey,
} from 'src/lib/pool/v4/sdk'
import { sushiSwapV4CLPositionManagerAbi_modifyLiquidities } from 'sushi/evm'
import { encodeFunctionData, type Hex } from 'viem'

export function getV4ClaimFeesCalldata(
  positions: readonly { tokenId: bigint; poolKey: SushiSwapV4PoolKey }[],
  deadline: bigint,
): Hex {
  const uniqueTokenIds = new Set(positions.map(({ tokenId }) => tokenId))
  if (!positions.length || uniqueTokenIds.size !== positions.length) {
    throw new Error('Select distinct positions to claim fees.')
  }

  const planner = new SushiSwapV4ActionsPlanner()
  for (const { tokenId, poolKey } of positions) {
    // A zero liquidity change realizes fees without withdrawing principal.
    planner.add(SushiSwapV4Action.CL_DECREASE_LIQUIDITY, [
      tokenId,
      0n,
      0n,
      0n,
      '0x',
    ])
    // Taking credits also rejects negative deltas rather than settling them.
    planner.add(SushiSwapV4Action.TAKE_PAIR, [
      poolKey.currency0,
      poolKey.currency1,
      SUSHISWAP_V4_MSG_SENDER,
    ])
  }

  return encodeFunctionData({
    abi: sushiSwapV4CLPositionManagerAbi_modifyLiquidities,
    functionName: 'modifyLiquidities',
    args: [planner.encode(), deadline],
  })
}
