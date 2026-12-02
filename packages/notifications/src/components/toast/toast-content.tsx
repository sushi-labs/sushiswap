'use client'

import { ArrowTopRightOnSquareIcon } from '@heroicons/react/24/outline'
import { classNames } from '@sushiswap/ui'
import type { ReactNode } from 'react'
import type { NotificationVariant } from '../../types'

interface ToastContentProps {
  icon?: ReactNode
  summary: ReactNode | ReactNode[]
  code?: boolean
  href?: string | undefined
  status?: ToastStatus
  variant?: NotificationVariant
}

const circlePath = 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z'

const statusStyles = {
  pending: {
    paths: [
      'M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.183M21.015 4.356v4.992h-4.992',
      'M19.969 14.135a8.25 8.25 0 0 1-13.803 3.7l-3.181-3.183M2.985 19.644v-4.992h4.992',
    ],
    default: 'bg-muted text-muted-foreground',
    perps: 'bg-perps-blue/10 text-perps-blue',
  },
  success: {
    paths: ['M4.5 12.75l6 6 9-13.5'],
    default: 'bg-green/10 text-green-700 dark:text-green black:text-green',
    perps: 'bg-perps-green/10 text-perps-green',
  },
  error: {
    paths: [circlePath, 'M12 9v3.75', 'M12 15.75h.01'],
    default: 'bg-red/10 text-red dark:text-red-400 black:text-red',
    perps: 'bg-perps-red/10 text-perps-red',
  },
  info: {
    paths: [
      circlePath,
      'M11.25 11.25l.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021',
      'M12 8.25h.01',
    ],
    default: 'bg-blue/10 text-blue',
    perps: 'bg-perps-blue/10 text-perps-blue',
  },
}

export type ToastStatus = keyof typeof statusStyles

export function ToastContent({
  icon,
  href,
  summary,
  code = false,
  status = 'info',
  variant = 'default',
}: ToastContentProps) {
  const { paths } = statusStyles[status]

  return (
    <div
      data-toast-variant={variant}
      className="flex items-start gap-3 py-3 pl-3 pr-10"
    >
      <div
        className={classNames(
          'flex size-8 shrink-0 items-center justify-center rounded-full',
          statusStyles[status][variant],
        )}
      >
        {icon ?? (
          <svg
            aria-hidden="true"
            className={classNames(
              'size-4',
              status === 'pending' && 'motion-safe:animate-toast-icon-spin',
            )}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
          >
            {paths.map((path) => (
              <path
                key={path}
                d={path}
                pathLength={1}
                className="motion-safe:animate-toast-icon-draw motion-safe:[stroke-dasharray:1] motion-safe:[stroke-dashoffset:1] motion-safe:[stroke-opacity:0]"
              />
            ))}
          </svg>
        )}
      </div>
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
