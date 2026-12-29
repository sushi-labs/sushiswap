'use client'

import { useIsMounted } from '@sushiswap/hooks'
import { Button, Card, CardContent, CardHeader, CardTitle } from '@sushiswap/ui'
import { type ReactNode, useState } from 'react'
import { SteerPositionRemove } from 'src/lib/steer/components/steer-liquidity-management/remove'
import { SteerPositionDetails } from 'src/lib/steer/components/steer-liquidity-management/steer-position-details'
import { Connect } from 'src/lib/wagmi/systems/checker/connect'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import { getEvmChainById } from 'sushi/evm'
import type { VaultActionIdentity } from './vault-deposit-dialog'
import { VaultTransactionDialog } from './vault-transaction-dialog'

export function VaultBalance({
  vault,
  pair,
  icon,
}: VaultActionIdentity): ReactNode {
  const isMounted = useIsMounted()
  const address = useAccount('evm')

  return (
    <Card variant="outline">
      {isMounted && address ? (
        <SteerPositionDetails
          vault={vault}
          emptyState={
            <VaultBalanceMessage>
              You haven&apos;t deposited into this vault yet.
            </VaultBalanceMessage>
          }
          unavailableState={
            <VaultBalanceMessage>
              Your position balance is currently unavailable.
            </VaultBalanceMessage>
          }
          actions={<VaultRemoveDialog vault={vault} pair={pair} icon={icon} />}
        />
      ) : (
        <VaultBalanceMessage
          action={<Connect namespace="evm" fullWidth={false} size="default" />}
        >
          Connect your wallet to view your vault position.
        </VaultBalanceMessage>
      )}
    </Card>
  )
}

function VaultRemoveDialog({
  vault,
  pair,
  icon,
}: Pick<VaultActionIdentity, 'vault' | 'pair' | 'icon'>): ReactNode {
  const [open, setOpen] = useState(false)

  return (
    <div className="flex justify-start">
      <VaultTransactionDialog
        open={open}
        onOpenChange={setOpen}
        icon={icon}
        title="Remove from Vault"
        description={`${pair} · ${getEvmChainById(vault.chainId).name}`}
        trigger={<Button variant="ghost">Remove deposit</Button>}
      >
        <SteerPositionRemove vault={vault} onConfirmed={() => setOpen(false)} />
      </VaultTransactionDialog>
    </div>
  )
}

function VaultBalanceMessage({
  action,
  children,
}: {
  action?: ReactNode
  children: ReactNode
}): ReactNode {
  return (
    <>
      <CardHeader>
        <CardTitle>Your balance</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{children}</p>
        {action && <div className="flex justify-start">{action}</div>}
      </CardContent>
    </>
  )
}
