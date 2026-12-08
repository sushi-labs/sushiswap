'use client'

import * as TogglePrimitive from '@radix-ui/react-toggle'
import { cva, type VariantProps } from 'class-variance-authority'
import classNames from 'classnames'
import * as React from 'react'

const secondaryToggleClasses =
  'hover:bg-muted hover:text-muted-foreground data-[state=on]:bg-secondary'

const toggleVariants = cva(
  [
    'inline-flex gap-2 items-center cursor-pointer justify-center text-sm font-medium transition-colors data-[state=on]:text-primary disabled:pointer-events-none disabled:opacity-50 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ring-pink',
    'data-[state=on]:[anchor-name:--active-toggle]',
    'supports-[anchor-scope:--active-toggle]:group-data-[animated=true]/toggle-group:data-[state=on]:bg-transparent supports-[anchor-scope:--active-toggle]:group-data-[animated=true]/toggle-group:data-[state=on]:border-transparent',
  ],
  {
    variants: {
      variant: {
        default: '',
        outline:
          'bg-transparent !border border-accent hover:bg-secondary hover:text-accent-foreground',
        rounded: 'rounded-lg',
        ghost:
          'rounded-xl bg-transparent text-muted-foreground data-[state=off]:hover:text-primary data-[state=on]:bg-muted',
      },
      size: {
        xs: 'h-[26px] px-3 text-xs',
        default: 'h-9 px-4',
        sm: 'h-8 px-3.5',
        lg: 'h-10 px-6',
      },
    },
    compoundVariants: [
      {
        variant: ['default', 'outline'],
        class: 'rounded-full',
      },
      {
        variant: ['default', 'rounded'],
        class:
          'bg-transparent data-[state=on]:border-accent border data-[state=off]:border-transparent data-[state=off]:text-muted-foreground data-[state=off]:hover:text-primary',
      },
      {
        variant: ['default', 'outline', 'rounded'],
        class: secondaryToggleClasses,
      },
      {
        variant: null,
        class: ['rounded-full', secondaryToggleClasses],
      },
    ],
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export interface ToggleProps
  extends React.ComponentPropsWithoutRef<typeof TogglePrimitive.Root>,
    VariantProps<typeof toggleVariants> {
  testId?: string
}

const Toggle = React.forwardRef<
  React.ElementRef<typeof TogglePrimitive.Root>,
  ToggleProps
>(({ testId, id, className, variant, size, ...props }, ref) => (
  <TogglePrimitive.Root
    id={id}
    data-variant={variant ?? undefined}
    {...(testId || id ? { 'testdata-id': `${testId || id}-button` } : {})}
    ref={ref}
    className={classNames(toggleVariants({ variant, size, className }))}
    {...props}
  />
))

Toggle.displayName = TogglePrimitive.Root.displayName

const toggleGroupVariants = cva('relative isolate flex gap-1', {
  variants: {
    variant: {
      default: 'rounded-full after:rounded-full',
      // The outer radius equals the toggle radius plus the group padding.
      rounded: 'rounded-[0.625rem] after:rounded-lg',
      ghost: 'after:rounded-xl after:bg-muted',
    },
  },
  compoundVariants: [
    {
      variant: ['default', 'rounded'],
      class:
        'bg-muted p-0.5 after:border after:border-accent after:bg-secondary',
    },
    {
      variant: ['default', 'rounded', 'ghost'],
      class: [
        'group/toggle-group [anchor-scope:--active-toggle]',
        "after:pointer-events-none after:absolute after:-z-10 after:hidden after:content-['']",
        'after:left-[anchor(--active-toggle_left,0px)] after:top-[anchor(--active-toggle_top,0px)] after:w-[anchor-size(--active-toggle_width,0px)] after:h-[anchor-size(--active-toggle_height,0px)]',
        'after:transition-[left,top,width,height] after:duration-200 after:ease-out motion-reduce:after:transition-none',
        'supports-[anchor-scope:--active-toggle]:data-[animated=true]:has-[[data-state=on]]:after:block has-[[data-state=on]:disabled]:after:opacity-50',
      ],
    },
  ],
  defaultVariants: { variant: 'default' },
})

const ToggleGroup = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'> &
    VariantProps<typeof toggleGroupVariants> & {
      /** Disable the shared indicator for groups with multiple pressed toggles. */
      animated?: boolean
    }
>(({ className, variant, animated = true, ...props }, ref) => (
  <div
    data-animated={animated}
    className={toggleGroupVariants({ variant, className })}
    ref={ref}
    {...props}
  />
))

ToggleGroup.displayName = 'ToggleGroup'

export { Toggle, ToggleGroup, toggleVariants }
