'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@sushiswap/ui'
import type { ReactElement } from 'react'
import { ConnectButton } from 'src/lib/wagmi/components/connect-button'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import { PoolPositionDesktop } from './pool-position-desktop'

export function PoolPosition(): ReactElement {
  const address = useAccount('evm')

  if (address) return <PoolPositionDesktop />
  return (
    <Card variant="outline">
      <CardHeader>
        <CardTitle className="text-sm text-muted-foreground !font-normal">
          Unstaked Position Value
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ConnectButton fullWidth variant="default" size="xl" />
      </CardContent>
    </Card>
  )
}
