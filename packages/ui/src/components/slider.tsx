'use client'

import * as SliderPrimitive from '@radix-ui/react-slider'
import classNames from 'classnames'
import * as React from 'react'

const Slider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> & {
    trackClassName?: string
    rangeClassName?: string
    thumbClassName?: string
    thumbAriaLabel?: string
  }
>(
  (
    {
      className,
      trackClassName,
      rangeClassName,
      thumbClassName,
      thumbAriaLabel,
      ...props
    },
    ref,
  ) => (
    <SliderPrimitive.Root
      ref={ref}
      className={classNames(
        'relative flex w-full touch-none select-none items-center',
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track
        className={classNames(
          'relative h-2 w-full grow overflow-hidden rounded-full bg-muted black:bg-white/[0.04]',
          trackClassName,
        )}
      >
        <SliderPrimitive.Range
          className={classNames('absolute h-full bg-pink', rangeClassName)}
        />
      </SliderPrimitive.Track>
      {props.defaultValue ? (
        props.defaultValue.map((_el, i) => (
          <SliderPrimitive.Thumb
            key={i}
            aria-label={thumbAriaLabel}
            className={classNames(
              'block h-5 w-5 rounded-full border-2 border-pink bg-pink hover:ring-4 ring-offset-background ring-accent transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50',
              thumbClassName,
            )}
          />
        ))
      ) : props.value ? (
        props.value.map((_el, i) => (
          <SliderPrimitive.Thumb
            key={i}
            aria-label={thumbAriaLabel}
            className={classNames(
              'block h-5 w-5 rounded-full border-2 border-pink bg-pink hover:ring-4 ring-offset-background ring-accent transition-colors disabled:pointer-events-none disabled:opacity-50',
              thumbClassName,
            )}
          />
        ))
      ) : (
        <SliderPrimitive.Thumb
          aria-label={thumbAriaLabel}
          className={classNames(
            'block h-5 w-5 rounded-full border-2 border-pink bg-pink hover:ring-4 ring-offset-background ring-accent transition-colors disabled:pointer-events-none disabled:opacity-50',
            thumbClassName,
          )}
        />
      )}
    </SliderPrimitive.Root>
  ),
)
Slider.displayName = SliderPrimitive.Root.displayName

export { Slider }
