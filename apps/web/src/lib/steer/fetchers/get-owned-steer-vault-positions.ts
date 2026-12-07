import type { EvmAddress, EvmID } from 'sushi/evm'
import type { PublicClient } from 'viem'
import { getAccountPositions } from '../utils/get-account-position'
import { getTotalSupplies } from '../utils/get-total-supply'
import { getBalanceOfs } from './get-balance-of'
import { getVaultsReserves } from './get-vault-reserves'

interface GetOwnedSteerVaultPositions {
  client: Pick<PublicClient, 'multicall'>
  account: EvmAddress
  vaultIds: EvmID[]
}

interface OwnedSteerVaultPositions {
  positions: ReturnType<typeof getAccountPositions>
  isPartial: boolean
}

export async function getOwnedSteerVaultPositions({
  client,
  account,
  vaultIds,
}: GetOwnedSteerVaultPositions): Promise<OwnedSteerVaultPositions> {
  const uniqueVaultIds = [...new Set(vaultIds)]
  if (!uniqueVaultIds.length) return { positions: [], isPartial: false }

  const accountBalances = await getBalanceOfs({
    client,
    account,
    vaultIds: uniqueVaultIds,
  })
  if (!accountBalances.length) {
    throw new Error('Unable to read vault share balances')
  }

  const hasMissingBalances = accountBalances.length !== uniqueVaultIds.length
  const heldBalances = accountBalances.filter(({ balance }) => balance > 0n)
  if (!heldBalances.length) {
    return { positions: [], isPartial: hasMissingBalances }
  }

  const heldVaultIds = heldBalances.map(({ vaultId }) => vaultId)
  const [totalSupplies, vaultReserves] = await Promise.all([
    getTotalSupplies({ client, vaultIds: heldVaultIds }),
    getVaultsReserves({ client, vaultIds: heldVaultIds }),
  ])
  const suppliesByVault = new Map(
    totalSupplies.map((supply) => [supply.vaultId, supply]),
  )
  const reservesByVault = new Map(
    vaultReserves
      .filter((reserves) => reserves !== null)
      .map((reserves) => [reserves.vaultId, reserves]),
  )
  const completeInputs = heldBalances.flatMap((balance) => {
    const supply = suppliesByVault.get(balance.vaultId)
    const reserves = reservesByVault.get(balance.vaultId)
    if (!supply || supply.totalSupply === 0n || !reserves) return []

    return [{ balance, supply, reserves }]
  })

  return {
    positions: getAccountPositions({
      accountBalances: completeInputs.map(({ balance }) => balance),
      totalSupplies: completeInputs.map(({ supply }) => supply),
      vaultReserves: completeInputs.map(({ reserves }) => reserves),
    }),
    isPartial:
      hasMissingBalances || completeInputs.length !== heldBalances.length,
  }
}
