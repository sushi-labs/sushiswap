import { getChainIdAddressFromId } from 'sushi'
import { type EvmAddress, type EvmID, erc20Abi_balanceOf } from 'sushi/evm'
import { type PublicClient, zeroAddress } from 'viem'

interface GetBalanceOfsContracts {
  account: EvmAddress
  vaultIds: EvmID[]
}

export function getBalanceOfsContracts({
  account,
  vaultIds,
}: GetBalanceOfsContracts) {
  return vaultIds.map((id) => {
    const { chainId, address } = getChainIdAddressFromId(id)

    return {
      abi: erc20Abi_balanceOf,
      chainId,
      address,
      account: zeroAddress,
      args: [account] as const,
      functionName: 'balanceOf' as const,
    }
  })
}

interface GetBalanceOfs extends GetBalanceOfsContracts {
  client: Pick<PublicClient, 'multicall'>
}

export async function getBalanceOfs({
  client,
  account,
  vaultIds,
}: GetBalanceOfs) {
  const result = await client.multicall({
    allowFailure: true,
    contracts: getBalanceOfsContracts({ account, vaultIds }),
  })

  return result.flatMap((res, i) => {
    if (typeof res.result === 'undefined') return []
    return getBalanceOfsSelect(vaultIds[i]!, res.result)
  })
}

export function getBalanceOfsSelect(
  vaultId: EvmID,
  result: bigint,
): { vaultId: EvmID; balance: bigint } {
  return {
    vaultId,
    balance: result,
  }
}

interface GetBalanceOf {
  client: PublicClient
  account: EvmAddress
  vaultId: EvmID
}

export async function getBalanceOf({ client, account, vaultId }: GetBalanceOf) {
  const results = await getBalanceOfs({ client, account, vaultIds: [vaultId] })

  if (!results[0]) {
    throw new Error(`Failed to fetch balance of for vault ${vaultId}`)
  }

  return results[0]!.balance
}
