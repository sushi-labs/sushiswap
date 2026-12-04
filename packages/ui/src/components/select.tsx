'use client'

import { CheckIcon, ChevronDownIcon } from '@heroicons/react/24/outline'
import * as SelectPrimitive from '@radix-ui/react-select'
import classNames from 'classnames'
import { ChevronUpIcon } from 'lucide-react'
import type { FC } from 'react'
import * as React from 'react'
import { useUIAppearance } from '../ui-appearance'
import { textFieldVariants } from './text-field-variants'

const Select = SelectPrimitive.Root

const SelectGroup = SelectPrimitive.Group

const SelectValue = SelectPrimitive.Value

const SelectIcon = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Icon>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Icon>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.Icon ref={ref} {...props} asChild>
    <ChevronDownIcon
      strokeWidth={2}
      width={16}
      height={16}
      className={classNames('w-4 h-4', className)}
    />
  </SelectPrimitive.Icon>
))
SelectIcon.displayName = SelectPrimitive.Icon.displayName

const SelectTrigger = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>
>(({ className, children, ...props }, ref) => {
  const appearance = useUIAppearance()
  const content = props.asChild ? (
    children
  ) : (
    <div className="flex gap-2 items-center justify-between w-full">
      {children}
      <SelectIcon />
    </div>
  )

  return (
    <>
      <SelectPrimitive.Trigger
        ref={ref}
        className={textFieldVariants({
          appearance,
          className: classNames(className, 'flex justify-between items-center'),
        })}
        {...props}
      >
        {content}
      </SelectPrimitive.Trigger>
    </>
  )
})
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName

const SelectContent = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(
  (
    {
      className,
      children,
      collisionPadding = 8,
      sideOffset = 4,
      position = 'popper',
      ...props
    },
    ref,
  ) => {
    const appearance = useUIAppearance()
    return (
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          data-ui-appearance={appearance === 'perps' ? appearance : undefined}
          ref={ref}
          collisionPadding={collisionPadding}
          sideOffset={sideOffset}
          className={classNames(
            'max-h-[--radix-select-content-available-height] p-0.5 relative z-50 min-w-[8rem] overflow-hidden shadow-md animate-in fade-in-80',
            appearance === 'perps'
              ? 'rounded-xl paper bg-white/50 dark:bg-slate-800/50'
              : 'rounded-2xl border border-accent bg-background',
            'black:bg-black/50',
            position === 'popper' && 'translate-y-1 ',
            className,
          )}
          position={position}
          {...props}
        >
          <SelectPrimitive.ScrollUpButton>
            <ChevronUpIcon
              strokeWidth={2}
              width={16}
              height={16}
              className="mx-auto"
            />
          </SelectPrimitive.ScrollUpButton>
          <SelectPrimitive.Viewport
            className={classNames(
              'p-1',
              position === 'popper' &&
                'h-[var(--radix-select-trigger-height)]  min-w-[var(--radix-select-trigger-width)]',
            )}
          >
            {children}
          </SelectPrimitive.Viewport>
          <SelectPrimitive.ScrollDownButton>
            <ChevronUpIcon
              strokeWidth={2}
              width={16}
              height={16}
              className="rotate-180 mx-auto"
            />
          </SelectPrimitive.ScrollDownButton>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    )
  },
)
SelectContent.displayName = SelectPrimitive.Content.displayName

const SelectLabel = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Label>
>(({ className, ...props }, ref) => (
  <>
    <input
      value={props['aria-label']}
      placeholder="hidden placeholder"
      className="hidden peer"
    />
    <SelectPrimitive.Label
      ref={ref}
      className={classNames(
        'py-1.5 pl-8 pr-2 text-sm font-semibold',
        className,
      )}
      {...props}
    />
  </>
))
SelectLabel.displayName = SelectPrimitive.Label.displayName

const SelectItem = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(({ className, children, ...props }, ref) => {
  const isPerps = useUIAppearance() === 'perps'
  return (
    <SelectPrimitive.Item
      ref={ref}
      className={classNames(
        'relative flex w-full select-none cursor-pointer items-center py-2 pl-8 pr-2 text-sm outline-none focus:bg-accent data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        isPerps
          ? 'rounded-md hover:bg-secondary text-gray-700 dark:text-slate-300'
          : 'rounded-xl hover:!bg-muted text-muted-foreground',
        'black:text-accent-foreground',
        className,
      )}
      {...props}
    >
      <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <CheckIcon
            strokeWidth={3}
            width={16}
            height={16}
            className={isPerps ? 'text-blue' : 'text-pink'}
          />
        </SelectPrimitive.ItemIndicator>
      </span>

      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  )
})
SelectItem.displayName = SelectPrimitive.Item.displayName

const SelectSeparator = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.Separator
    ref={ref}
    className={classNames('-mx-1 my-1 h-px bg-muted', className)}
    {...props}
  />
))
SelectSeparator.displayName = SelectPrimitive.Separator.displayName

const SelectCaption: FC<{ children: React.ReactNode; isError?: boolean }> = ({
  children,
  isError,
}) => {
  if (!children) return <></>

  return (
    <span
      className={classNames(
        isError ? 'text-red' : '',
        'mt-1.5 inline-block px-3 text-sm text-muted-foreground',
      )}
    >
      {children}
    </span>
  )
}

export {
  Select,
  SelectCaption,
  SelectContent,
  SelectGroup,
  SelectIcon,
  SelectItem,
  SelectLabel,
  SelectPrimitive,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}
