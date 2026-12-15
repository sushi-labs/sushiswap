import { classNames } from '@sushiswap/ui'
import { SwitchArrowsIcon } from '@sushiswap/ui/icons/switch-arrows-icon'
import type { ReactElement } from 'react'

export function SwitchTokensButton({
  onClick,
  disabled,
}: {
  onClick?: () => void
  disabled?: boolean
}): ReactElement {
  // Halve the card's gap-4 on each side so the inputs stay one gap apart
  // and the button stays centered regardless of its height.
  return (
    <div className="-my-2 flex h-0 items-center justify-center">
      <button
        type="button"
        aria-label="Switch tokens"
        onClick={onClick}
        disabled={disabled}
        className={classNames(
          'z-10 rounded-full border border-accent bg-control px-7 py-3 shadow-[0_4px_16px_rgba(4,2,15,0.05)] backdrop-blur-[20px]',
          !disabled && 'group cursor-pointer transition-shadow hover:shadow-sm',
        )}
      >
        <SwitchArrowsIcon
          aria-hidden="true"
          className="size-3.5 transition-transform group-hover:rotate-180"
        />
      </button>
    </div>
  )
}
