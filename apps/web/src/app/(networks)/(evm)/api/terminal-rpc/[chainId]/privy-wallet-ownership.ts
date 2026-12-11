import { Buffer } from 'node:buffer'
import { selectTerminalEvmWallet } from 'src/lib/wallet/privy/select-terminal-evm-wallet'
import { type EvmAddress, isEvmAddress } from 'sushi/evm'
import { isAddressEqual } from 'viem'
import { z } from 'zod'

const privyUser = z.object({
  id: z.string(),
  linked_accounts: z.array(z.unknown()),
})

const embeddedEvmWallet = z.object({
  type: z.literal('wallet'),
  chain_type: z.literal('ethereum'),
  wallet_client_type: z.literal('privy'),
  connector_type: z.literal('embedded'),
  wallet_index: z.number().nullish(),
  address: z.custom<EvmAddress>(
    (address) => typeof address === 'string' && isEvmAddress(address),
  ),
})

export async function isPrivyTerminalEvmWallet({
  appId,
  appSecret,
  userId,
  address,
  signal,
}: {
  appId: string
  appSecret: string
  userId: string
  address: EvmAddress
  signal: AbortSignal
}): Promise<boolean> {
  const credentials = Buffer.from(`${appId}:${appSecret}`).toString('base64')
  const response = await fetch(
    `https://api.privy.io/v1/users/${encodeURIComponent(userId)}`,
    {
      headers: {
        Authorization: `Basic ${credentials}`,
        'privy-app-id': appId,
      },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.any([signal, AbortSignal.timeout(5_000)]),
    },
  )
  if (response.status === 404) return false
  if (!response.ok) throw new Error('Could not look up the Privy user')

  const user = privyUser.parse(await response.json())
  if (user.id !== userId) throw new Error('Privy returned an unexpected user')

  const wallets = user.linked_accounts.flatMap((account) => {
    const wallet = embeddedEvmWallet.safeParse(account)
    if (!wallet.success) return []
    return [
      { address: wallet.data.address, walletIndex: wallet.data.wallet_index },
    ]
  })
  const selected = selectTerminalEvmWallet(wallets)
  return selected !== undefined && isAddressEqual(selected.address, address)
}
