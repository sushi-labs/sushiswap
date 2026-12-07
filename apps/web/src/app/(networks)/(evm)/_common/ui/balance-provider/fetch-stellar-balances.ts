import type { StellarAddress, StellarContractAddress } from 'sushi/stellar'
import { getTokenBalance } from '../../../../(non-evm)/stellar/_common/lib/soroban/token-helpers'

interface FetchStellarBalancesParams {
  tokenAddresses: StellarContractAddress[]
  account: StellarAddress
}

export async function fetchStellarBalances({
  tokenAddresses,
  account,
}: FetchStellarBalancesParams): Promise<ReadonlyMap<StellarAddress, bigint>> {
  const uniqueTokenAddresses = Array.from(new Set(tokenAddresses))

  const balances = await Promise.all(
    uniqueTokenAddresses.map(async (address) => {
      const balance = await getTokenBalance(account, address)
      return [address, balance] as const
    }),
  )

  return new Map(balances)
}
