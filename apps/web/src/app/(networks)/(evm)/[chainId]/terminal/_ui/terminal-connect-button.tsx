'use client'

import { Button, type ButtonProps } from '@sushiswap/ui'
import type { ReactElement } from 'react'
import { useTerminalWallet } from '../_lib/terminal-wallet-provider'

export function TerminalConnectButton({
  children = 'Connect',
  size = 'sm',
  ...props
}: Pick<
  ButtonProps,
  'children' | 'className' | 'fullWidth' | 'size' | 'variant'
>): ReactElement {
  const { connect, connecting, ready } = useTerminalWallet()

  return (
    <Button
      {...props}
      size={size}
      loading={connecting}
      disabled={!ready || connecting}
      onClick={connect}
    >
      {children}
    </Button>
  )
}
