import type { GetPortfolioWallet } from '@sushiswap/graph-client/data-api'
import { sha256, stringToHex } from 'viem'

type WalletAddress = NonNullable<GetPortfolioWallet[keyof GetPortfolioWallet]>

export function getPortfolioUserId(address: WalletAddress): string {
  // EVM checksum casing can differ by connector. Solana and Stellar are case-sensitive.
  const wallet = address.startsWith('0x') ? address.toLowerCase() : address
  return sha256(stringToHex(`sushi:portfolio-currency:${wallet}`))
}
