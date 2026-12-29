import { getDisplayAddress } from 'src/lib/wallet/get-display-address'
import { truncateString } from 'sushi'
import { type EvmAddress, isEvmAddress, normalizeEvmAddress } from 'sushi/evm'

export type AccountType = 'vault' | 'master' | 'sub'

export type ActiveAccount = {
  address: EvmAddress<'n'>
  type: AccountType
  walletAddress: EvmAddress<'n'>
  name: string
}

type LeaderVault = {
  address: EvmAddress
}

function areAddressesEqual(
  left: EvmAddress | null | undefined,
  right: EvmAddress | null | undefined,
): boolean {
  return Boolean(left && right && left.toLowerCase() === right.toLowerCase())
}

/** Selections persisted by earlier releases contain checksummed addresses. */
export function normalizeActiveAccount(
  activeAccount: ActiveAccount | null,
): ActiveAccount | null {
  if (
    typeof activeAccount?.address !== 'string' ||
    !isEvmAddress(activeAccount.address) ||
    typeof activeAccount.walletAddress !== 'string' ||
    !isEvmAddress(activeAccount.walletAddress)
  ) {
    return null
  }

  return {
    ...activeAccount,
    address: normalizeEvmAddress(activeAccount.address),
    walletAddress: normalizeEvmAddress(activeAccount.walletAddress),
  }
}

export function getMasterAccount(address: EvmAddress<'n'>): ActiveAccount {
  return {
    address,
    type: 'master',
    walletAddress: address,
    name: truncateString(getDisplayAddress(address), 10, 'middle'),
  }
}

export function reconcileActiveAccountWithWallet(
  activeAccount: ActiveAccount | null,
  walletAddress: EvmAddress<'n'> | undefined,
): ActiveAccount | null {
  if (!walletAddress) {
    return null
  }

  if (
    !activeAccount ||
    !areAddressesEqual(activeAccount.walletAddress, walletAddress) ||
    (activeAccount.type !== 'master' &&
      activeAccount.type !== 'vault' &&
      activeAccount.type !== 'sub') ||
    (activeAccount.type === 'master' &&
      !areAddressesEqual(activeAccount.address, walletAddress))
  ) {
    return getMasterAccount(walletAddress)
  }

  return activeAccount
}

export function reconcileActiveAccountWithAccounts(
  activeAccount: ActiveAccount | null,
  walletAddress: EvmAddress<'n'> | undefined,
  accounts: readonly { address: EvmAddress; type: AccountType }[],
): ActiveAccount | null {
  const account = reconcileActiveAccountWithWallet(activeAccount, walletAddress)

  if (!walletAddress || !account || account.type === 'master') {
    return account
  }

  const isAvailableAccount = accounts.some(
    (option) =>
      option.type === account.type &&
      areAddressesEqual(option.address, account.address),
  )

  return isAvailableAccount ? account : getMasterAccount(walletAddress)
}

export function reconcileActiveAccountWithLeaderVaults(
  activeAccount: ActiveAccount | null,
  walletAddress: EvmAddress<'n'> | undefined,
  leaderVaults: readonly LeaderVault[],
): ActiveAccount | null {
  if (!walletAddress) {
    return null
  }

  if (!activeAccount || activeAccount.type !== 'vault') {
    return activeAccount
  }

  return reconcileActiveAccountWithAccounts(
    activeAccount,
    walletAddress,
    leaderVaults.map((vault) => ({ address: vault.address, type: 'vault' })),
  )
}
