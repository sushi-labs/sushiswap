'use client'
import {
  getTerminalDefinition,
  type TerminalChainId,
  type TerminalPoolKey,
} from '@sushiswap/graph-client/data-api'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@sushiswap/ui'
import { useQuery } from '@tanstack/react-query'
import type { EvmCurrency } from 'sushi/evm'
import { TicketSkeleton } from '../pool/[poolKey]/pool-skeletons'
import { SwapTicket } from '../pool/[poolKey]/swap/swap-ticket'

export function QuickBuy({
  pool,
  chainId,
  amount,
  payCurrency,
  onClose,
}: {
  pool: TerminalPoolKey
  chainId: TerminalChainId
  amount: string
  payCurrency: EvmCurrency
  onClose: () => void
}) {
  const definition = useQuery({
    queryKey: ['terminal', 'definition', pool],
    queryFn: () => getTerminalDefinition({ key: pool }),
  })
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Quick buy</DialogTitle>
        </DialogHeader>
        {definition.data ? (
          <SwapTicket
            chainId={chainId}
            def={definition.data}
            initialAmount={amount}
            payCurrency={payCurrency}
          />
        ) : definition.isError ? (
          <p role="alert" className="text-sm text-red">
            Unable to load the pool.
          </p>
        ) : (
          <TicketSkeleton />
        )}
      </DialogContent>
    </Dialog>
  )
}
