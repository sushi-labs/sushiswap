'use client'

import type { TerminalChainId } from '@sushiswap/graph-client/data-api'
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  TextField,
} from '@sushiswap/ui'
import { NetworkIcon } from '@sushiswap/ui/icons/network-icon'
import { type ReactElement, useEffect, useId, useState } from 'react'
import { CurrencyInput } from 'src/lib/wagmi/components/web3-input/currency'
import { type EvmAddress, getEvmChainById } from 'sushi/evm'
import { useTerminalExternalWallet } from '../_lib/use-terminal-external-wallet'
import { useTerminalTransferAmount } from '../_lib/use-terminal-transfer-amount'
import {
  isTerminalWithdrawalRecipient,
  useTerminalWithdraw,
} from '../_lib/use-terminal-withdraw'

export function TerminalWithdrawDialog({
  address,
  chainId,
  open,
  onOpenChange,
}: {
  address: EvmAddress
  chainId: TerminalChainId
  open: boolean
  onOpenChange(open: boolean): void
}): ReactElement {
  const chain = getEvmChainById(chainId)
  const externalAddress = useTerminalExternalWallet(address)?.address
  const withdrawal = useTerminalWithdraw({ address, chainId })
  const { amount, error, getInputProps, clearAmount, reset } =
    useTerminalTransferAmount({
      chainId,
      account: address,
      enabled: open,
      reserveGas: true,
    })
  const recipientId = useId()
  const recipientErrorId = useId()
  const [recipientText, setRecipientText] = useState<string>()

  // A restoring wallet may become available after the dialog opens. Once the
  // recipient has been filled or edited, keep it stable for this transfer.
  useEffect(() => {
    if (open && externalAddress && !withdrawal.isPending) {
      setRecipientText((current) => current ?? externalAddress)
    }
  }, [externalAddress, open, withdrawal.isPending])

  const recipient = recipientText?.trim() ?? ''
  const recipientValid = isTerminalWithdrawalRecipient(recipient, address)
  const recipientError = Boolean(recipient && !recipientValid)

  function changeOpen(nextOpen: boolean): void {
    if (!nextOpen) {
      setRecipientText(undefined)
      reset()
      if (!withdrawal.isPending) withdrawal.reset()
    }
    onOpenChange(nextOpen)
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Withdraw from your terminal wallet</DialogTitle>
          <DialogDescription className="flex items-center gap-2">
            <NetworkIcon chainId={chainId} width={20} height={20} />
            Send funds on {chain.name}.
          </DialogDescription>
        </DialogHeader>

        <form
          className="space-y-3"
          onSubmit={async (event) => {
            event.preventDefault()
            if (!recipientValid || !amount || withdrawal.isPending) return
            const confirmation = withdrawal.withdraw({ amount, recipient })
            clearAmount()
            if (await confirmation) changeOpen(false)
          }}
        >
          <CurrencyInput
            {...getInputProps(withdrawal.isPending)}
            id="terminal-withdraw-amount"
            label="Withdraw amount"
          />
          {error && (
            <p role="alert" className="text-xs text-red">
              {error}
            </p>
          )}
          <div className="space-y-2">
            <label htmlFor={recipientId} className="text-sm font-medium">
              Recipient address
            </label>
            <TextField
              id={recipientId}
              type="text"
              value={recipientText ?? ''}
              placeholder="0x…"
              onValueChange={setRecipientText}
              disabled={withdrawal.isPending}
              isError={recipientError}
              aria-invalid={recipientError}
              aria-describedby={recipientError ? recipientErrorId : undefined}
              autoComplete="off"
              spellCheck={false}
              className="font-mono"
            />
            {recipientError && (
              <p
                id={recipientErrorId}
                role="alert"
                className="text-xs text-red"
              >
                Enter a valid recipient address different from your terminal
                wallet.
              </p>
            )}
          </div>
          <Button
            type="submit"
            fullWidth
            disabled={!amount || !recipientValid}
            loading={withdrawal.isPending}
          >
            Withdraw
          </Button>
        </form>
        <p role="alert" className="sr-only">
          {withdrawal.error}
        </p>
      </DialogContent>
    </Dialog>
  )
}
