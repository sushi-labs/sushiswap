'use client'

import { ArrowTopRightOnSquareIcon } from '@heroicons/react/24/outline'
import { classNames } from '@sushiswap/ui'
import {
  StatusIcon,
  type StatusIconProps,
} from '@sushiswap/ui/icons/status-icon'
import type { ReactElement, ReactNode } from 'react'
import type { NotificationVariant } from '../../types'

interface ToastContentProps {
  icon?: ReactNode
  summary: ReactNode | ReactNode[]
  code?: boolean
  href?: string | undefined
  status?: ToastStatus
  variant?: NotificationVariant
}

export type ToastStatus = StatusIconProps['status']

export function ToastContent({
  icon,
  href,
  summary,
  code = false,
  status = 'info',
  variant = 'default',
}: ToastContentProps): ReactElement {
  return (
    <div
      data-toast-variant={variant}
      className="flex items-start gap-3 py-3 pl-3 pr-10"
    >
      <StatusIcon status={status} variant={variant} icon={icon} />
      <div className="flex min-h-8 min-w-0 flex-1 flex-col justify-center gap-1 [overflow-wrap:anywhere]">
        {code ? (
          <code
            className={classNames(
              'scroll max-h-20 overflow-auto whitespace-pre-wrap rounded-lg px-2 py-1 text-xs leading-relaxed',
              variant === 'perps' ? 'bg-white/[0.07]' : 'bg-muted',
            )}
          >
            {summary}
          </code>
        ) : (
          <span className="text-sm font-medium leading-5">{summary}</span>
        )}
        {href && (
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className={classNames(
              'inline-flex w-fit items-center gap-1 rounded text-xs font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink',
              variant === 'perps'
                ? 'text-perps-muted-70'
                : 'text-muted-foreground',
            )}
          >
            View on explorer
            <ArrowTopRightOnSquareIcon aria-hidden="true" className="size-3" />
          </a>
        )}
      </div>
    </div>
  )
}
