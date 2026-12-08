'use client'

import * as TabsPrimitive from '@radix-ui/react-tabs'
import { cva, type VariantProps } from 'class-variance-authority'
import classNames from 'classnames'
import * as React from 'react'

const Tabs = TabsPrimitive.Root

const tabsListVariants = cva('inline-flex items-center text-muted-foreground', {
  variants: {
    variant: {
      default: [
        'isolate justify-center rounded-full bg-muted p-0.5',
        'after:rounded-full after:bg-secondary black:after:bg-accent',
      ],
      rounded: [
        'isolate justify-center gap-1 rounded-[0.625rem] bg-muted p-0.5',
        'after:rounded-lg after:border after:border-accent after:bg-secondary',
      ],
      underline: [
        'w-full justify-start gap-8 border-b border-b-accent',
        'after:-bottom-px after:h-0.5 after:bg-pink',
      ],
      perps:
        'after:rounded-lg after:bg-white after:shadow-sm dark:after:bg-accent black:after:bg-accent',
      'perps-pill': [
        'after:rounded-full after:bg-gradient-to-b after:from-[#EDF1F3]/[0.05] after:to-[#EDF1F3]/[0.015]',
        'after:shadow-[inset_1.5px_2px_1px_-2px_rgba(255,255,255,0.2),inset_-1.5px_-1.5px_1px_-2px_rgba(255,255,255,0.125)]',
        'has-[[data-state=active]:hover]:after:from-[#EDF1F3]/[0.13] has-[[data-state=active]:hover]:after:to-[#EDF1F3]/[0.05]',
      ],
    },
    animated: {
      true: '',
      false: '',
    },
  },
  compoundVariants: [
    {
      variant: ['perps', 'perps-pill'],
      class:
        'isolate border border-accent h-10 justify-center rounded-lg bg-background p-1 px-0.5',
    },
    {
      variant: ['default', 'rounded', 'underline', 'perps', 'perps-pill'],
      class: [
        'relative [anchor-scope:--active-tab]',
        "after:pointer-events-none after:absolute after:hidden after:invisible after:content-['']",
        'after:left-[anchor(--active-tab_left,0px)] after:w-[anchor-size(--active-tab_width,0px)]',
        'after:transition-[left,top,width,height] after:duration-200 after:ease-out motion-reduce:after:transition-none',
        'has-[[data-state=active]:disabled]:after:opacity-50',
      ],
    },
    {
      variant: ['default', 'perps'],
      class: 'after:border after:border-accent black:after:border-white/[0.08]',
    },
    {
      variant: ['default', 'rounded', 'perps', 'perps-pill'],
      class: [
        'after:-z-10',
        'after:top-[anchor(--active-tab_top,0px)] after:h-[anchor-size(--active-tab_height,0px)]',
      ],
    },
    {
      variant: ['default', 'rounded', 'underline', 'perps', 'perps-pill'],
      animated: true,
      // Keep display stable while Radix switches the active anchor.
      class:
        'group/tabs-list supports-[anchor-scope:--active-tab]:after:block has-[[data-state=active]]:after:visible',
    },
  ],
  defaultVariants: {
    variant: 'default',
    animated: true,
  },
})

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List> &
    VariantProps<typeof tabsListVariants>
>(({ className, variant = 'default', animated, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    data-variant={variant}
    className={tabsListVariants({ variant, animated, className })}
    {...props}
  />
))
TabsList.displayName = TabsPrimitive.List.displayName

const tabsTriggerVariants = cva(
  'inline-flex items-center justify-center whitespace-nowrap font-medium transition-all ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:text-primary',
  {
    variants: {
      variant: {
        default: [
          'border rounded-full px-3 py-1.5 text-sm data-[state=inactive]:border-transparent data-[state=active]:border-accent data-[state=active]:bg-secondary black:data-[state=active]:bg-accent black:data-[state=active]:border-white/[0.08]',
          'supports-[anchor-scope:--active-tab]:group-data-[variant=default]/tabs-list:data-[state=active]:bg-transparent supports-[anchor-scope:--active-tab]:group-data-[variant=default]/tabs-list:data-[state=active]:border-transparent',
        ],
        rounded: [
          'h-9 rounded-lg border bg-transparent px-4 text-sm hover:bg-muted data-[state=inactive]:border-transparent data-[state=inactive]:text-muted-foreground data-[state=active]:border-accent data-[state=active]:bg-secondary',
          'supports-[anchor-scope:--active-tab]:group-data-[variant=rounded]/tabs-list:data-[state=active]:bg-transparent supports-[anchor-scope:--active-tab]:group-data-[variant=rounded]/tabs-list:data-[state=active]:border-transparent',
        ],
        underline: [
          '-mb-px rounded-none border-b-2 border-b-transparent bg-transparent px-0 py-1.5 text-muted-foreground data-[state=active]:border-b-pink',
          'supports-[anchor-scope:--active-tab]:group-data-[variant=underline]/tabs-list:data-[state=active]:border-b-transparent',
        ],
        perps: [
          'border rounded-lg px-3 py-1.5 text-sm ring-blue',
          'data-[state=inactive]:border-transparent data-[state=active]:shadow-sm data-[state=active]:border-accent data-[state=active]:bg-white',
          'dark:data-[state=active]:bg-accent',
          'black:data-[state=active]:bg-accent black:data-[state=active]:border-white/[0.08]',
          'supports-[anchor-scope:--active-tab]:group-data-[variant^=perps]/tabs-list:data-[state=active]:bg-transparent supports-[anchor-scope:--active-tab]:group-data-[variant^=perps]/tabs-list:data-[state=active]:border-transparent supports-[anchor-scope:--active-tab]:group-data-[variant^=perps]/tabs-list:data-[state=active]:shadow-none',
          'supports-[anchor-scope:--active-tab]:group-data-[variant=perps-pill]/tabs-list:data-[state=active]:bg-none',
        ],
      },
    },
    compoundVariants: [
      {
        variant: ['default', 'rounded', 'underline', 'perps'],
        class: 'data-[state=active]:[anchor-name:--active-tab]',
      },
      {
        variant: ['default', 'rounded', 'underline'],
        class: 'ring-pink data-[state=inactive]:hover:text-primary',
      },
    ],
    defaultVariants: {
      variant: 'default',
    },
  },
)

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> &
    VariantProps<typeof tabsTriggerVariants>
>(({ className, variant, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={tabsTriggerVariants({ variant, className })}
    {...props}
  />
))
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    tabIndex={-1}
    ref={ref}
    className={classNames('mt-2 focus-visible:none', className)}
    {...props}
  />
))
TabsContent.displayName = TabsPrimitive.Content.displayName

export { Tabs, TabsContent, TabsList, TabsPrimitive, TabsTrigger }
