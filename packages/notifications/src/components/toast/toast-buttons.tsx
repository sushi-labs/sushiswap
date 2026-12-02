import { Button, classNames, LinkExternal } from '@sushiswap/ui'
import type { FC } from 'react'

interface ToastButtons {
  href?: string
  onDismiss(): void
  variant?: 'default' | 'perps'
}

export const ToastButtons: FC<ToastButtons> = ({
  href,
  onDismiss,
  variant = 'default',
}) => {
  return (
    <div
      className={classNames(
        href ? 'grid-cols-2' : 'grid-cols-1',
        'grid gap-2 px-3 pb-3',
      )}
    >
      <Button
        type="button"
        size="sm"
        onClick={onDismiss}
        variant={variant === 'default' ? 'secondary' : 'perps-secondary'}
      >
        Dismiss
      </Button>

      {href && (
        <Button
          asChild
          size="sm"
          variant={variant === 'default' ? 'secondary' : 'perps-secondary'}
        >
          <LinkExternal href={href}>Transaction</LinkExternal>
        </Button>
      )}
    </div>
  )
}
