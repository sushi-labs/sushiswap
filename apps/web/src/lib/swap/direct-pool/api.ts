import { isLaunchpadV2ChainId, type LaunchpadV2ChainId, szevm } from 'sushi/evm'
import * as z from 'zod'
import { type DirectPoolRoute, directPoolDeployments } from './types'

const uintStringSchema = z.string().regex(/^\d+$/)
const bytes32Schema = z.templateLiteral([
  '0x',
  z.string().regex(/^[0-9a-f]{64}$/i),
])

const commonQuoteInput = z.object({
  chainId: z.coerce
    .number()
    .pipe(
      z.custom<LaunchpadV2ChainId>(
        (value) => typeof value === 'number' && isLaunchpadV2ChainId(value),
      ),
    ),
  tokenIn: szevm.address(),
  tokenOut: szevm.address(),
  amount: z
    .string()
    .refine(
      (value) =>
        /^\d{1,78}$/.test(value) &&
        BigInt(value) > 0n &&
        BigInt(value) < 2n ** 256n,
    ),
  feeTier: z.coerce
    .number()
    .int()
    .min(0)
    .max(2 ** 24 - 1),
})

const v3QuoteInput = commonQuoteInput.extend({
  deployment: z.enum(directPoolDeployments),
  poolAddress: szevm.address(),
})
const singletonQuoteInput = commonQuoteInput.extend({
  manager: szevm.address(),
  hooks: szevm.address(),
  poolId: bytes32Schema,
})

export const directPoolQuoteInputSchema = z
  .discriminatedUnion('deployment', [
    v3QuoteInput,
    singletonQuoteInput.extend({
      deployment: z.literal('uniswap-v4'),
      tickSpacing: z.coerce.number().int().min(1).max(32767),
    }),
    singletonQuoteInput.extend({
      deployment: z.literal('sushiswap-v4'),
      parameters: bytes32Schema,
    }),
  ])
  .transform((input): DirectPoolQuoteInput => {
    const { chainId, tokenIn, tokenOut, amount } = input
    if ('poolAddress' in input) {
      const { deployment, poolAddress: address, feeTier } = input
      return {
        chainId,
        tokenIn,
        tokenOut,
        amount,
        pool: { deployment, address, feeTier },
      }
    }

    const { manager, hooks, poolId, feeTier } = input
    const identity = { manager, hooks, poolId, feeTier }
    const pool =
      input.deployment === 'uniswap-v4'
        ? {
            ...identity,
            deployment: input.deployment,
            tickSpacing: input.tickSpacing,
          }
        : {
            ...identity,
            deployment: input.deployment,
            parameters: input.parameters,
          }
    return { chainId, tokenIn, tokenOut, amount, pool }
  })

export const directPoolQuoteResponseSchema = z.object({
  amountOut: uintStringSchema,
  gasEstimate: uintStringSchema,
})

export type DirectPoolQuoteInput = DirectPoolRoute & {
  amount: string
}

export type DirectPoolQuoteResponse = z.output<
  typeof directPoolQuoteResponseSchema
>

export function getDirectPoolQuoteUrl({
  chainId,
  pool,
  tokenIn,
  tokenOut,
  amount,
}: DirectPoolQuoteInput): string {
  const params = new URLSearchParams({
    chainId: chainId.toString(),
    deployment: pool.deployment,
    tokenIn,
    tokenOut,
    amount,
    feeTier: pool.feeTier.toString(),
  })
  if ('poolId' in pool) {
    params.set('manager', pool.manager)
    params.set('poolId', pool.poolId)
    params.set('hooks', pool.hooks)
    if (pool.deployment === 'uniswap-v4')
      params.set('tickSpacing', pool.tickSpacing.toString())
    else params.set('parameters', pool.parameters)
  } else {
    params.set('poolAddress', pool.address)
  }
  return `/api/direct-pool/quote?${params.toString()}`
}
