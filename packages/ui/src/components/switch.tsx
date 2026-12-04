'use client'

import * as SwitchPrimitives from '@radix-ui/react-switch'
import classNames from 'classnames'
import * as React from 'react'
import { useUIAppearance } from '../ui-appearance'

const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root> & {
    thumbClassName?: string
  }
>(({ className, thumbClassName, ...props }, ref) => {
  const appearance = useUIAppearance()

  return (
    <SwitchPrimitives.Root
      className={classNames(
        'peer inline-flex h-[24px] w-[44px] shrink-0 cursor-pointer items-center rounded-full border-2 focus:border-2 border-transparent ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        appearance === 'perps'
          ? 'ring-blue data-[state=checked]:bg-blue'
          : 'ring-pink data-[state=checked]:bg-pink',
        'data-[state=unchecked]:bg-black/[0.10]',
        'dark:data-[state=unchecked]:bg-white/[0.10]',
        'black:data-[state=unchecked]:bg-white/[0.10]',
        className,
      )}
      {...props}
      ref={ref}
    >
      <SwitchPrimitives.Thumb
        className={classNames(
          'pointer-events-none transition-colors block h-5 w-5 rounded-full ring-0 transition-transform data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0',
          'data-[state=unchecked]:bg-gray-50 data-[state=checked]:bg-white',
          appearance === 'perps'
            ? 'dark:data-[state=unchecked]:bg-slate-900'
            : 'dark:data-[state=unchecked]:bg-background',
          'dark:data-[state=checked]:bg-white',
          'black:data-[state=unchecked]:bg-black black:data-[state=checked]:bg-white',
          thumbClassName ?? '',
        )}
      />
    </SwitchPrimitives.Root>
  )
})
Switch.displayName = SwitchPrimitives.Root.displayName

export { Switch }
