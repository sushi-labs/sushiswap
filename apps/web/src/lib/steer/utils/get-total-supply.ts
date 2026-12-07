import { getChainIdAddressFromId } from 'sushi'
import { type EvmID, erc20Abi_totalSupply } from 'sushi/evm'
import { type PublicClient, zeroAddress } from 'viem'

interface GetTotalSuppliesContracts {
  vaultIds: EvmID[]
}

export function getTotalSuppliesContracts({
  vaultIds,
}: GetTotalSuppliesContracts) {
  return vaultIds.map((id) => {
    const { chainId, address } = getChainIdAddressFromId(id)

    return {
      abi: erc20Abi_totalSupply,
      chainId,
      address,
      account: zeroAddress,
      functionName: 'totalSupply' as const,
    }
  })
}

interface GetTotalSupplies extends GetTotalSuppliesContracts {
  client: Pick<PublicClient, 'multicall'>
}

export async function getTotalSupplies({ client, vaultIds }: GetTotalSupplies) {
  const result = await client.multicall({
    allowFailure: true,
    contracts: getTotalSuppliesContracts({ vaultIds }),
  })

  return result.flatMap((res, i) => {
    if (typeof res.result === 'undefined') return []
    return getTotalSuppliesSelect(vaultIds[i]!, res.result)
  })
}

export function getTotalSuppliesSelect(
  vaultId: EvmID,
  result: bigint,
): { vaultId: EvmID; totalSupply: bigint } {
  return {
    vaultId,
    totalSupply: result,
  }
}

interface GetTotalSupply {
  client: PublicClient
  vaultId: EvmID
}

export async function getTotalSupply({ client, vaultId }: GetTotalSupply) {
  const results = await getTotalSupplies({ client, vaultIds: [vaultId] })

  if (!results[0]) {
    throw new Error(`Failed to fetch total supply for vault ${vaultId}`)
  }

  return results[0]!.totalSupply
}
