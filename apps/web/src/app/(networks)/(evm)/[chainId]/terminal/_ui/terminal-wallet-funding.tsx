'use client'

import type { TerminalChainId } from '@sushiswap/graph-client/data-api'
import { type ReactElement, useEffect, useState } from 'react'
import type { EvmAddress } from 'sushi/evm'
import { useBalance } from 'wagmi'
import { useTerminalPortfolio } from '../_lib/use-terminal-portfolio'
import { TerminalDepositDialog } from './terminal-deposit-dialog'

function readFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === 'true'
  } catch {
    return false
  }
}

function saveFlag(key: string): void {
  try {
    window.localStorage.setItem(key, 'true')
  } catch {
    // The prompt still respects in-memory state if storage is unavailable.
  }
}

export function TerminalWalletFunding({
  address,
  chainId,
  manualOpen,
  onClose,
}: {
  address: EvmAddress
  chainId: TerminalChainId
  manualOpen: boolean
  onClose(): void
}): ReactElement {
  const walletKey = `sushi:terminal:funding:${address.toLowerCase()}`
  const dismissedKey = `${walletKey}:dismissed`
  const fundedKey = `${walletKey}:${chainId}:funded`
  const [dismissed, setDismissed] = useState(() => readFlag(dismissedKey))
  const [funded, setFunded] = useState(() => readFlag(fundedKey))
  const [onboardingOpen, setOnboardingOpen] = useState(false)

  const native = useBalance({
    chainId,
    address,
    query: { enabled: !funded, refetchInterval: 30_000 },
  })
  const portfolio = useTerminalPortfolio(chainId, funded ? undefined : address)
  const hasBalance =
    (native.data?.value ?? 0n) > 0n ||
    portfolio.data?.tokens.some(({ balance }) => /^\d*[1-9]\d*$/.test(balance))

  useEffect(() => {
    if (!funded && hasBalance) {
      saveFlag(fundedKey)
      setFunded(true)
    }
  }, [funded, fundedKey, hasBalance])

  useEffect(() => {
    if (
      !dismissed &&
      !funded &&
      !hasBalance &&
      !native.isPending &&
      !portfolio.isPending
    ) {
      setOnboardingOpen(true)
    }
  }, [dismissed, funded, hasBalance, native.isPending, portfolio.isPending])

  function closeDeposit(open: boolean): void {
    if (open) return
    saveFlag(dismissedKey)
    setDismissed(true)
    setOnboardingOpen(false)
    onClose()
  }

  function confirmFunding(
    recipient: EvmAddress,
    depositChainId: TerminalChainId,
  ): void {
    if (
      recipient.toLowerCase() !== address.toLowerCase() ||
      depositChainId !== chainId
    )
      return
    saveFlag(fundedKey)
    setFunded(true)
  }

  return (
    <TerminalDepositDialog
      address={address}
      chainId={chainId}
      open={manualOpen || onboardingOpen}
      onOpenChange={closeDeposit}
      onFunded={confirmFunding}
    />
  )
}
