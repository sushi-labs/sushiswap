import { classNames } from '@sushiswap/ui'

export function LiveIndicator({ live }: { live: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-normal text-muted-foreground"
      aria-live="polite"
    >
      <span
        aria-hidden="true"
        className={classNames(
          'size-1.5 rounded-full',
          live ? 'animate-pulse bg-green' : 'bg-yellow',
        )}
      />
      {live ? 'Live' : 'Connecting'}
    </span>
  )
}
