interface IndexedWallet {
  address: string
  walletIndex?: number | null
}

function indexOrLast({ walletIndex }: IndexedWallet): number {
  return typeof walletIndex === 'number' &&
    Number.isSafeInteger(walletIndex) &&
    walletIndex >= 0
    ? walletIndex
    : Number.POSITIVE_INFINITY
}

/** Choose the same embedded wallet from Privy's client and server account lists. */
export function selectTerminalEvmWallet<TWallet extends IndexedWallet>(
  wallets: readonly TWallet[],
): TWallet | undefined {
  let primary: TWallet | undefined
  for (const wallet of wallets) {
    const index = indexOrLast(wallet)
    if (
      !primary ||
      index < indexOrLast(primary) ||
      (index === indexOrLast(primary) &&
        wallet.address.toLowerCase() < primary.address.toLowerCase())
    ) {
      primary = wallet
    }
  }
  return primary
}
