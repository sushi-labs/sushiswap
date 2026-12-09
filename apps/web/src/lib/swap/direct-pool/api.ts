import {
  type EvmAddress,
  isLaunchpadV2ChainId,
  type LaunchpadV2ChainId,
  szevm,
} from 'sushi/evm'
import * as z from 'zod'
import { type DirectPoolDescriptor, directPoolDeployments } from './types'

const uintStringSchema = z.string().regex(/^\d+$/)

export const directPoolQuoteInputSchema = z
  .object({
    chainId: z.coerce
      .number()
      .pipe(
        z.custom<LaunchpadV2ChainId>(
          (value) => typeof value === 'number' && isLaunchpadV2ChainId(value),
        ),
      ),
    deployment: z.enum(directPoolDeployments),
    poolAddress: szevm.address(),
    tokenIn: szevm.address(),
    tokenOut: szevm.address(),
    amount: z
      .string()
      .refine((value) => /^\d+$/.test(value) && BigInt(value) > 0n),
    feeTier: z.coerce
      .number()
      .int()
      .min(0)
      .max(2 ** 24 - 1),
  })
  .transform(({ deployment, poolAddress, feeTier, ...quote }) => ({
    ...quote,
    pool: { deployment, address: poolAddress, feeTier },
  }))

export const directPoolQuoteResponseSchema = z.object({
  amountOut: uintStringSchema,
  gasEstimate: uintStringSchema,
})

export interface DirectPoolQuoteInput {
  pool: DirectPoolDescriptor
  chainId: LaunchpadV2ChainId
  tokenIn: EvmAddress
  tokenOut: EvmAddress
  amount: string
}

export type DirectPoolQuoteResponse = z.output<
  typeof directPoolQuoteResponseSchema
>

export function getDirectPoolQuoteUrl(input: DirectPoolQuoteInput): string {
  const params = new URLSearchParams({
    chainId: input.chainId.toString(),
    deployment: input.pool.deployment,
    poolAddress: input.pool.address,
    tokenIn: input.tokenIn,
    tokenOut: input.tokenOut,
    amount: input.amount,
    feeTier: input.pool.feeTier.toString(),
  })

  return `/api/direct-pool/quote?${params.toString()}`
}
