import { getChainIdAddressFromId } from 'sushi'
import type { EvmID } from 'sushi/evm'

interface GetAccountPositions {
  accountBalances: { vaultId: EvmID; balance: bigint }[]
  totalSupplies: { vaultId: EvmID; totalSupply: bigint }[]
  vaultReserves: {
    vaultId: EvmID
    reserve0: bigint
    reserve1: bigint
  }[]
}

export function getAccountPositions({
  accountBalances,
  totalSupplies,
  vaultReserves,
}: GetAccountPositions) {
  return accountBalances.flatMap(({ vaultId, balance: accountBalance }) => {
    const supply = totalSupplies.find((entry) => entry.vaultId === vaultId)
    const reserves = vaultReserves.find((entry) => entry.vaultId === vaultId)

    if (!supply || !reserves) {
      return []
    }

    const { totalSupply } = supply
    let token0Balance = 0n
    let token1Balance = 0n

    if (totalSupply !== 0n) {
      token0Balance = (reserves.reserve0 * accountBalance) / totalSupply
      token1Balance = (reserves.reserve1 * accountBalance) / totalSupply
    }

    const { address, chainId } = getChainIdAddressFromId(vaultId)
    return {
      id: vaultId,
      address,
      chainId,
      steerTokenSupply: totalSupply,
      steerTokenBalance: accountBalance,
      token0Balance,
      token1Balance,
    }
  })
}

interface GetAccountPosition {
  vaultId: EvmID
  accountBalance: bigint
  totalSupply: bigint
  vaultReserves: {
    reserve0: bigint
    reserve1: bigint
  }
}

export async function getAccountPosition({
  vaultId,
  accountBalance,
  totalSupply,
  vaultReserves,
}: GetAccountPosition) {
  return getAccountPositions({
    accountBalances: [{ vaultId, balance: accountBalance }],
    totalSupplies: [{ vaultId, totalSupply }],
    vaultReserves: [{ vaultId, ...vaultReserves }],
  })[0]
}
