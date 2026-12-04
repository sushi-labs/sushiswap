import { ArrowTopRightOnSquareIcon } from '@heroicons/react/20/solid'
import { classNames } from '@sushiswap/ui'
import { getLaunchpadProviderConfig } from '../../_lib/launchpad-provider'
import type { LaunchpadProvider } from '../../types'
import { LaunchpadProviderMark } from './launchpad-provider-mark'

export function LaunchpadProviderBadge({
  provider,
  variant = 'chip',
  className,
}: {
  provider: LaunchpadProvider
  variant?: 'chip' | 'mark'
  className?: string
}) {
  const config = getLaunchpadProviderConfig(provider)

  if (variant === 'mark') {
    return (
      <span
        title={`Launched on ${config.label}`}
        className={classNames(
          'grid h-6 w-6 place-items-center rounded-full bg-background ring-1 ring-inset ring-accent',
          className,
        )}
      >
        <LaunchpadProviderMark provider={provider} size="sm" />
        <span className="sr-only">Launched on {config.label}</span>
      </span>
    )
  }

  const classes = classNames(
    'inline-flex h-7 items-center gap-1.5 rounded-full border border-accent bg-muted pl-1.5 pr-2.5 text-xs font-medium text-primary',
    className,
  )

  return (
    <span className={classes}>
      <LaunchpadProviderMark provider={provider} size="sm" />
      {config.label}
    </span>
  )
}
