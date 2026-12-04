import { Slot, Slottable } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import * as React from 'react'

import type { IconComponent } from '../types'
import { buttonIconVariants } from './button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from './tooltip'

const iconButtonVariants = cva(
  'rounded-full cursor-pointer whitespace-nowrap inline-flex gap-2 items-center justify-center font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
  {
    variants: {
      variant: {
        default: 'text-white',
        destructive:
          'bg-red hover:bg-red-600 focus:bg-red-700 active:bg-red-600 text-white',
        warning:
          'bg-amber-400 hover:bg-amber-500 focus:bg-amber-600 active:bg-amber-500 text-amber-900',
        outline: 'hover:bg-muted',
        secondary: 'bg-secondary hover:bg-muted focus:bg-accent',
        ghost: 'focus:bg-accent',
        link: 'font-semibold !p-0 !h-[unset] !min-h-[unset]',
        blank: '',
        'perps-default':
          'bg-gradient-to-b text-perps-blue from-[#349BFE]/[0.13] to-[#349BFE]/[0.05] shadow-[inset_1.5px_2px_1px_-2px_rgba(52,155,254,0.4),inset_-1.5px_-1.5px_1px_-2px_rgba(52,155,254,0.325)] transition-all hover:from-[#349BFE]/[0.18] hover:to-[#349BFE]/[0.08] hover:border-[#349BFE]/[0.15]',
        'perps-secondary':
          'bg-gradient-to-b text-white from-[#EDF1F3]/[0.05] to-[#EDF1F3]/[0.015] shadow-[inset_1.5px_2px_1px_-2px_rgba(255,255,255,0.2),inset_-1.5px_-1.5px_1px_-2px_rgba(255,255,255,0.125)] transition-all hover:from-[#EDF1F3]/[0.13] hover:to-[#EDF1F3]/[0.05] hover:border-white/[0.15]',
        'perps-tertiary':
          'bg-gradient-to-b text-white from-white/[0.16] to-white/[0.048] shadow-[inset_1.5px_2px_1px_-2px_rgba(243,237,239,0.4),inset_-1.5px_-1.5px_1px_-2px_rgba(243,237,239,0.325)] transition-all hover:from-[#EDF1F3]/[0.13] hover:to-[#EDF1F3]/[0.05] hover:border-white/[0.15]',
        'perps-long':
          'bg-gradient-to-b text-perps-green from-[#52FA8D]/[0.13] to-[#52FA8D]/[0.05] shadow-[inset_1.5px_2px_1px_-2px_rgba(82,250,141,0.3),inset_-1.5px_-1.5px_1px_-2px_rgba(82,250,141,0.225)] transition-all hover:from-[#52FA8D]/[0.18] hover:to-[#52FA8D]/[0.08] hover:border-[#52FA8D]/[0.15]',
        'perps-short':
          'bg-gradient-to-b text-perps-red from-[#FB7185]/[0.13] to-[#FB7185]/[0.05] shadow-[inset_1.5px_2px_1px_-2px_rgba(251,113,133,0.3),inset_-1.5px_-1.5px_1px_-2px_rgba(251,113,133,0.225)] transition-all hover:from-[#FB7185]/[0.18] hover:to-[#FB7185]/[0.08] hover:border-[#FB7185]/[0.15]',
        'sushi-gradient':
          'bg-sushi-gradient text-white shadow-[inset_0px_1px_4px_1px_#FFFFFF65] transition-all border-sushi-gradient',
      },
      size: {
        xs: 'min-h-[26px] h-[26px] min-w-[26px] w-[26px] text-xs',
        sm: 'min-h-[36px] h-[36px] min-w-[36px] w-[36px] text-sm',
        default: 'min-h-[40px] h-[40px] min-w-[40px] w-[40px] text-sm',
        lg: 'min-h-[44px] h-[44px] min-w-[44px] w-[44px]',
        xl: 'min-h-[52px] h-[52px] min-w-[52px] w-[52px]',
      },
      appearance: {
        default: 'ring-pink',
        perps: 'ring-blue',
      },
    },
    compoundVariants: [
      {
        appearance: 'default',
        variant: 'default',
        className:
          'bg-pink hover:bg-pink-600 focus:bg-pink-700 active:bg-pink-600',
      },
      {
        appearance: 'perps',
        variant: 'default',
        className:
          'bg-blue hover:bg-blue-600 focus:bg-blue-700 active:bg-blue-600',
      },
      {
        appearance: 'default',
        variant: 'outline',
        className:
          '!border border-accent bg-background hover:text-accent-foreground',
      },
      {
        appearance: 'perps',
        variant: 'outline',
        className:
          'border dark:border-slate-200/5 border-gray-900/5 focus:bg-accent',
      },
      {
        appearance: 'default',
        variant: 'secondary',
        className:
          'border border-accent black:bg-muted black:hover:bg-accent black:focus:bg-accent',
      },
      {
        appearance: 'default',
        variant: 'ghost',
        className: 'hover:bg-muted transition-all',
      },
      {
        appearance: 'perps',
        variant: 'ghost',
        className: 'hover:bg-secondary',
      },
      {
        appearance: 'default',
        variant: 'link',
        className: 'text-pink hover:underline hover:text-pink-700',
      },
      {
        appearance: 'perps',
        variant: 'link',
        className: 'text-blue hover:text-blue-700',
      },
    ],
    defaultVariants: {
      variant: 'default',
      size: 'default',
      appearance: 'default',
    },
  },
)

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof iconButtonVariants> {
  icon: IconComponent | string
  iconProps?: Omit<React.ComponentProps<'svg'>, 'width' | 'height'>
  name: string
  description?: string
  testId?: string
  asChild?: boolean
  children?: React.ReactNode
}

const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      appearance,
      className,
      children,
      asChild,
      icon: Icon,
      iconProps,
      description,
      size,
      variant = 'secondary',
      name,
      type,
      testId,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : 'button'

    const button = (
      <Comp
        {...(asChild ? {} : { type: type ?? 'button' })}
        aria-label={name}
        testdata-id={testId}
        className={iconButtonVariants({ appearance, variant, size, className })}
        ref={ref}
        {...props}
      >
        {typeof Icon === 'string' ? (
          <span
            className={buttonIconVariants({
              size,
              className: iconProps?.className,
            })}
          >
            {Icon}
          </span>
        ) : (
          <Icon
            {...iconProps}
            className={buttonIconVariants({
              size,
              className: iconProps?.className,
            })}
          />
        )}
        {asChild ? <Slottable>{children}</Slottable> : children}
      </Comp>
    )

    if (description) {
      return (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>{button}</TooltipTrigger>
            <TooltipContent side="bottom">
              <p>{description}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )
    }

    return button
  },
)
IconButton.displayName = 'IconButton'

export { IconButton, iconButtonVariants }
