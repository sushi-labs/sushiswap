import type { EvmAddress } from 'sushi/evm'
import { getAddress } from 'viem'

/**
 * Agent private keys have always been stored under the checksummed address.
 * Changing the casing would orphan the keys of existing users.
 */
export function getAgentStorageKey(
  address: EvmAddress<'n'> | undefined,
): string {
  return `sushi.perps.agent.${address ? getAddress(address) : undefined}`
}
