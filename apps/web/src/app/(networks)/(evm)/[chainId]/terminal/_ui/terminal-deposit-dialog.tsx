'use client'

import type { TerminalChainId } from '@sushiswap/graph-client/data-api'
import { createErrorToast } from '@sushiswap/notifications'
import {
  Button,
  ClipboardController,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@sushiswap/ui'
import { NetworkIcon } from '@sushiswap/ui/icons/network-icon'
import { type ReactElement, useId, useState } from 'react'
import { CurrencyInput } from 'src/lib/wagmi/components/web3-input/currency'
import { useSwitchChain } from 'src/lib/wallet'
import ConnectorsList from 'src/lib/wallet/components/wallet-connectors-list/wallet-connectors-list'
import { useWalletState } from 'src/lib/wallet/provider/wallet-state-provider'
import { shortenAddress } from 'sushi'
import { type EvmAddress, getEvmChainById } from 'sushi/evm'
import type { Connector } from 'wagmi'
import { useTerminalDeposit } from '../_lib/use-terminal-deposit'
import { useTerminalExternalWallet } from '../_lib/use-terminal-external-wallet'
import { useTerminalTransferAmount } from '../_lib/use-terminal-transfer-amount'

type DepositProps = { chainId: TerminalChainId; address: EvmAddress }

export function TerminalDepositDialog({
  address,
  chainId,
  open,
  onOpenChange,
  onFunded,
}: DepositProps & {
  open: boolean
  onOpenChange: (open: boolean) => void
  onFunded: (address: EvmAddress, chainId: TerminalChainId) => void
}): ReactElement {
  const chain = getEvmChainById(chainId)
  const transfer = useTerminalDeposit({ chainId, onFunded })
  const source = useTerminalExternalWallet(address)
  const { pendingWalletId } = useWalletState()
  const [showWallets, setShowWallets] = useState(false)
  const connectingWallet = showWallets && !source && Boolean(pendingWalletId)

  function changeOpen(nextOpen: boolean): void {
    if (!nextOpen) {
      setShowWallets(false)
      transfer.reset()
    }
    onOpenChange(nextOpen)
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen} modal={!connectingWallet}>
      <DialogContent
        className="max-h-[90dvh] overflow-y-auto"
        onInteractOutside={(event) => {
          // Wallet connectors can open their own confirmation UI.
          if (connectingWallet) event.preventDefault()
        }}
      >
        <DialogHeader>
          <DialogTitle>Deposit to your terminal wallet</DialogTitle>
          <DialogDescription>
            Fund your wallet to trade on {chain.name}.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 rounded-xl border border-accent p-3">
          <p className="flex items-center gap-2 text-sm font-medium">
            <NetworkIcon chainId={chainId} width={20} height={20} />
            Your {chain.name} deposit address
          </p>
          <p className="select-all break-all font-mono text-xs text-muted-foreground">
            {address}
          </p>
          <ClipboardController hideTooltip>
            {({ isCopied, setCopied }) => (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setCopied(address)}
              >
                {isCopied ? 'Address copied' : 'Copy address'}
              </Button>
            )}
          </ClipboardController>
          <p className="text-xs text-muted-foreground">
            To deposit from another wallet, send funds to this address on{' '}
            {chain.name}.
          </p>
        </div>

        {source ? (
          <ConnectedWalletDeposit
            key={`${source.connector.uid}:${source.address}:${chainId}:${address}`}
            address={address}
            chainId={chainId}
            source={source.address}
            sourceChainId={source.chainId}
            connector={source.connector}
            transfer={transfer}
            onConfirmed={() => changeOpen(false)}
          />
        ) : (
          <ConnectFundingWallet
            expanded={showWallets}
            onToggle={() => setShowWallets((current) => !current)}
          />
        )}
        <p role="alert" className="sr-only">
          {transfer.error}
        </p>
      </DialogContent>
    </Dialog>
  )
}

function ConnectFundingWallet({
  expanded,
  onToggle,
}: {
  expanded: boolean
  onToggle(): void
}): ReactElement {
  const optionsId = useId()

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">
        Connect a wallet to deposit directly into Terminal.
      </p>
      <Button
        type="button"
        fullWidth
        aria-expanded={expanded}
        aria-controls={optionsId}
        onClick={onToggle}
      >
        Connect Wallet
      </Button>
      <div id={optionsId} hidden={!expanded}>
        {expanded && <ConnectorsList namespace="evm" externalOnly />}
      </div>
    </div>
  )
}

function ConnectedWalletDeposit({
  address,
  chainId,
  source,
  sourceChainId,
  connector,
  transfer,
  onConfirmed,
}: DepositProps & {
  source: EvmAddress
  sourceChainId: number
  connector: Connector
  transfer: ReturnType<typeof useTerminalDeposit>
  onConfirmed(): void
}): ReactElement {
  const { amount, error, getInputProps, clearAmount } =
    useTerminalTransferAmount({ chainId, account: source })
  const switchError = 'Switch networks in your funding wallet to continue.'
  const {
    mutate: switchChain,
    isPending: isSwitching,
    isError: switchFailed,
  } = useSwitchChain({
    mutation: {
      onError() {
        createErrorToast(switchError, false)
      },
    },
  })
  const busy = transfer.isPending || isSwitching

  return (
    <form
      className="space-y-3"
      onSubmit={async (event) => {
        event.preventDefault()
        if (busy || sourceChainId !== chainId || !amount) return
        const confirmation = transfer.deposit({
          address,
          amount,
          chainId,
          connector,
          source,
        })
        clearAmount()
        if (await confirmation) onConfirmed()
      }}
    >
      <div>
        <p className="text-sm font-medium">Deposit from connected wallet</p>
        <p className="text-xs text-muted-foreground">
          {connector.name} · {shortenAddress(source)}
        </p>
      </div>
      <CurrencyInput
        {...getInputProps(busy)}
        id="terminal-deposit-amount"
        label="Deposit amount"
      />
      {error && (
        <p role="alert" className="text-xs text-red">
          {error}
        </p>
      )}
      {sourceChainId === chainId ? (
        <Button
          type="submit"
          fullWidth
          disabled={!amount || busy}
          loading={transfer.isPending}
        >
          Deposit
        </Button>
      ) : (
        <Button
          type="button"
          fullWidth
          loading={isSwitching}
          disabled={busy}
          onClick={() => switchChain({ chainId, connector })}
        >
          Switch to {getEvmChainById(chainId).name}
        </Button>
      )}
      <p role="alert" className="sr-only">
        {switchFailed && sourceChainId !== chainId ? switchError : undefined}
      </p>
    </form>
  )
}
