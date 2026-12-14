import { rpc, scValToBigInt } from '@stellar/stellar-sdk'
import {
  type AssembledTransaction,
  DEFAULT_TIMEOUT,
  type Result,
} from '@stellar/stellar-sdk/contract'
import type {
  StellarAccountAddress,
  StellarContractAddress,
} from 'sushi/stellar'
import { getRouterContractClient } from '../soroban/client'
import { contractAddresses } from '../soroban/contracts'
import {
  submitTransaction,
  waitForTransaction,
} from '../soroban/transaction-helpers'
import { extractErrorMessage } from '../utils/error-helpers'
import { executeWithOracleHints } from '../utils/slot-hint-helpers'

/**
 * Parameters for adding liquidity
 */
export interface AddLiquidityParams {
  poolAddress: StellarContractAddress
  token0Amount: string
  token1Amount: string
  token0Decimals: number
  token1Decimals: number
  tickLower: number
  tickUpper: number
  recipient?: string
  deadline?: number
}

/**
 * Parameters for single-hop swap
 */
export interface SwapExactInputSingleParams {
  pool: StellarContractAddress
  tokenIn: string
  tokenOut: string
  fee: number
  recipient: string
  deadline: number
  amountIn: bigint
  amountOutMinimum: bigint
  sqrtPriceLimitX96?: bigint
}

/**
 * Parameters for multi-hop swap
 */
export interface SwapExactInputParams {
  pools: StellarContractAddress[]
  path: string[]
  fees: number[]
  recipient: string
  deadline: number
  amountIn: bigint
  amountOutMinimum: bigint
}

/**
 * Swap quote result
 */
export interface SwapQuote {
  amountOut: bigint
  path: string[]
  fees: number[]
  routeType: 'direct' | 'multihop'
}

function assembleSwap(
  userAddress: string,
  params: SwapExactInputParams,
): Promise<AssembledTransaction<Result<bigint>>> {
  const router = getRouterContractClient({
    contractId: contractAddresses.ROUTER,
    publicKey: userAddress,
  })

  return executeWithOracleHints(params.pools, (hints) =>
    router.swap_exact_input_hints(
      {
        params: {
          sender: userAddress,
          path: params.path,
          fees: params.fees.map(Number),
          recipient: params.recipient,
          amount_in: params.amountIn,
          amount_out_minimum: params.amountOutMinimum,
          deadline: BigInt(params.deadline),
        },
        hints_by_hop: hints.map((hint) => hint.hints),
      },
      { timeoutInSeconds: DEFAULT_TIMEOUT, fee: 100000 },
    ),
  )
}

export async function simulateSwapFee(
  userAddress: StellarAccountAddress,
  params: SwapExactInputParams,
): Promise<{ resourceFee: bigint; maxFee: bigint }> {
  const transaction = await assembleSwap(userAddress, params)
  const { simulation, built } = transaction
  if (
    !simulation ||
    !rpc.Api.isSimulationSuccess(simulation) ||
    rpc.Api.isSimulationRestore(simulation) ||
    !built ||
    transaction.result.isErr()
  ) {
    throw new Error('Stellar swap simulation failed')
  }

  // The assembled fee already includes the resource fee and the inclusion bid.
  const resourceFee = BigInt(simulation.minResourceFee)
  const maxFee = BigInt(built.fee)
  if (resourceFee <= 0n || maxFee <= resourceFee) {
    throw new Error('Invalid Stellar swap fee')
  }
  return { resourceFee, maxFee }
}

export class SwapService {
  async swapExactInputSingle(
    userAddress: string,
    params: SwapExactInputSingleParams,
    signTransaction: (xdr: string) => Promise<string>,
  ): Promise<{ txHash: string; amountOut: bigint }> {
    return this.swapExactInput(
      userAddress,
      {
        pools: [params.pool],
        path: [params.tokenIn, params.tokenOut],
        fees: [params.fee],
        recipient: params.recipient,
        amountIn: params.amountIn,
        amountOutMinimum: params.amountOutMinimum,
        deadline: params.deadline,
      },
      signTransaction,
    )
  }

  async swapExactInput(
    userAddress: string,
    params: SwapExactInputParams,
    signTransaction: (xdr: string) => Promise<string>,
  ): Promise<{ txHash: string; amountOut: bigint }> {
    try {
      const assembledTransaction = await assembleSwap(userAddress, params)
      const simulationResult = assembledTransaction.simulation
      if (simulationResult && rpc.Api.isSimulationError(simulationResult)) {
        throw new Error(extractErrorMessage(simulationResult.error))
      }

      // Sign the transaction
      const unsignedXdr = assembledTransaction.toXDR()
      const signedXdr = await signTransaction(unsignedXdr)

      // Submit the signed XDR directly via raw RPC (same as single-hop)
      const { hash: txHash } = await submitTransaction(signedXdr)

      const txResult = await waitForTransaction(txHash)

      if (txResult.status === 'SUCCESS' && txResult.returnValue !== undefined) {
        // Extract output amount from return value
        const amountOut = scValToBigInt(txResult.returnValue)
        return {
          txHash: txHash,
          amountOut: amountOut,
        }
      } else {
        throw new Error(`Transaction ${txHash} ${txResult.status}`)
      }
    } catch (error) {
      console.error('Error in swapExactInput', error)
      throw error
    }
  }
}
