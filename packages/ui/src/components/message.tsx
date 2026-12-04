'use client'

import { XMarkIcon } from '@heroicons/react/20/solid'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import * as React from 'react'
import { useUIAppearance } from '../ui-appearance'

import { IconButton } from './iconbutton'

const messageVariants = cva('relative', {
  variants: {
    variant: {
      info: '',
      destructive: 'bg-red/10 text-red',
      warning: 'bg-yellow/10 dark:text-yellow text-amber-900',
      muted: 'bg-secondary',
      success: 'bg-green/10 text-green',
    },
    appearance: {
      default: '',
      perps: '',
    },
    size: {
      xs: 'p-6 text-xs rounded-lg',
      sm: 'p-6 text-sm rounded-lg',
      default: 'p-6 rounded-xl',
    },
  },
  compoundVariants: [
    {
      appearance: 'default',
      variant: 'info',
      className: 'bg-pink/10 text-pink',
    },
    { appearance: 'perps', variant: 'info', className: 'bg-blue/10 text-blue' },
  ],
  defaultVariants: {
    appearance: 'default',
    variant: 'info',
    size: 'default',
  },
})

export interface MessageProps
  extends React.HTMLAttributes<HTMLDivElement>,
    Omit<VariantProps<typeof messageVariants>, 'appearance'> {
  asChild?: boolean
  children?: React.ReactNode
  onClose?(): void
}

const Message = React.forwardRef<HTMLDivElement, MessageProps>(
  ({ onClose, variant, size, className, children, asChild, ...props }, ref) => {
    const appearance = useUIAppearance()
    const Comp = asChild ? Slot : 'div'

    return (
      <Comp
        {...props}
        ref={ref}
        className={messageVariants({ appearance, variant, size, className })}
      >
        {children}
        {onClose ? (
          <div className="absolute right-1 top-1 bottom-0">
            <IconButton
              appearance={appearance}
              variant="ghost"
              size="xs"
              name="close"
              icon={XMarkIcon}
              onClick={onClose}
            />
          </div>
        ) : null}
      </Comp>
    )
  },
)

Message.displayName = 'Message'

export { Message }
