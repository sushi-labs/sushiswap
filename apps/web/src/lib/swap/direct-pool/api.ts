import { LAUNCHPAD_V2_SUPPORTED_CHAIN_IDS, szevm } from 'sushi/evm'
import { isHash, maxInt16, maxUint24, maxUint256 } from 'viem'
import * as z from 'zod'
import {
  type DirectPoolQuote,
  type DirectPoolRoute,
  directPoolDeployments,
} from './types'

const uintStringSchema = z
  .string()
  .regex(/^\d{1,78}$/, { abort: true })
  .refine((value) => BigInt(value) <= maxUint256)
const bytes32Schema = z.string().refine(isHash)

const commonQuoteInput = z.object({
  chainId: z.coerce.number().pipe(z.literal(LAUNCHPAD_V2_SUPPORTED_CHAIN_IDS)),
  tokenIn: szevm.address(),
  tokenOut: szevm.address(),
  amount: uintStringSchema.refine((value) => BigInt(value) > 0n),
  feeTier: z.coerce.number().int().min(0).max(Number(maxUint24)),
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
      tickSpacing: z.coerce.number().int().min(1).max(Number(maxInt16)),
    }),
    singletonQuoteInput.extend({
      deployment: z.literal('sushiswap-v4'),
      parameters: bytes32Schema,
    }),
  ])
  .transform((input): DirectPoolQuoteInput => {
    const { chainId, tokenIn, tokenOut, amount, ...pool } = input
    if ('poolAddress' in pool) {
      const { poolAddress: address, ...rest } = pool
      return { chainId, tokenIn, tokenOut, amount, pool: { ...rest, address } }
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
    chainId: String(chainId),
    tokenIn,
    tokenOut,
    amount,
  })
  for (const [key, value] of Object.entries(pool)) {
    params.set(key === 'address' ? 'poolAddress' : key, String(value))
  }
  return `/api/direct-pool/quote?${params}`
}

export async function fetchDirectPoolQuote(
  route: DirectPoolRoute,
  amount: bigint,
  signal: AbortSignal,
): Promise<DirectPoolQuote> {
  const url = getDirectPoolQuoteUrl({ ...route, amount: amount.toString() })
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error('Failed to quote direct pool')
  const quote = directPoolQuoteResponseSchema.parse(await response.json())
  return {
    amountOut: BigInt(quote.amountOut),
    gasEstimate: BigInt(quote.gasEstimate),
  }
}
