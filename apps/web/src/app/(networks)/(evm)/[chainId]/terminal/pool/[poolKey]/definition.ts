import {
  getTerminalDefinition,
  type TerminalChainId,
  type TerminalPoolKey,
} from '@sushiswap/graph-client/data-api'
import { cacheLife } from 'next/cache'
import { notFound } from 'next/navigation'
import { isEvmAddress } from 'sushi/evm'
import { isHash } from 'viem'

export function validatedKey(
  chainId: TerminalChainId,
  segment: string,
): TerminalPoolKey {
  const key = segment.replace(/%3a/gi, ':')
  const [chain, address, id, ...extra] = key.split(':')
  if (
    chain !== String(chainId) ||
    !address ||
    !isEvmAddress(address) ||
    extra.length ||
    (id !== undefined && !isHash(id))
  )
    notFound()
  return key.toLowerCase() as TerminalPoolKey
}

export async function getDefinition(key: TerminalPoolKey) {
  'use cache'
  cacheLife({ revalidate: 3600 })
  try {
    return await getTerminalDefinition({ key })
  } catch (e) {
    if (e instanceof Error && e.message === 'Terminal pool not found')
      notFound()
    throw e
  }
}
