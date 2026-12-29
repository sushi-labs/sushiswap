import { isEvmAddress } from 'sushi/evm'
import { getAddress } from 'viem'

/** Addresses are normalized internally, but EVM users expect a checksum. */
export function getDisplayAddress(address: string): string {
  return isEvmAddress(address) ? getAddress(address) : address
}
