import { type Config, readContracts } from '@wagmi/core'
import type { EvmAddress, EvmChainId } from 'sushi/evm'
import { erc20Abi } from 'viem'

export async function fetchBalances(
  args: { token: string; user: string; chainId: EvmChainId }[],
  config: Config,
): Promise<Record<string, string>> {
  const balances = await readContracts(config, {
    allowFailure: true,
    contracts: args.map(
      ({ token, user, chainId }) =>
        ({
          address: token as EvmAddress,
          functionName: 'balanceOf',
          args: [user as EvmAddress],
          chainId,
          abi: erc20Abi,
        }) as const,
    ),
  }).then((values) =>
    values.map((value, i) => ({ ...args[i], value: value.result })),
  )

  return Object.fromEntries(
    balances
      .filter(({ value }) => value !== undefined && value > 0n)
      .map((balance) => [
        `${balance.chainId}:${balance.token}`,
        String(balance.value),
      ]),
  )
}
