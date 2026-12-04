'use client'

import * as SliderPrimitive from '@radix-ui/react-slider'
import classNames from 'classnames'
import * as React from 'react'
import { useUIAppearance } from '../ui-appearance'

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
  ) => {
    const isPerps = useUIAppearance() === 'perps'
    const thumbClasses = classNames(
      'block h-5 w-5 rounded-full border-2 hover:ring-4 ring-offset-background ring-accent transition-colors disabled:pointer-events-none disabled:opacity-50',
      isPerps ? 'border-primary bg-blue' : 'border-pink bg-pink',
    )
    return (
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
            'relative h-2 w-full grow overflow-hidden rounded-full black:bg-white/[0.04]',
            isPerps ? 'bg-secondary' : 'bg-muted',
            trackClassName,
          )}
        >
          <SliderPrimitive.Range
            className={classNames(
              'absolute h-full',
              isPerps ? 'bg-primary' : 'bg-pink',
              rangeClassName,
            )}
          />
        </SliderPrimitive.Track>
        {props.defaultValue ? (
          props.defaultValue.map((_el, i) => (
            <SliderPrimitive.Thumb
              key={i}
              aria-label={thumbAriaLabel}
              className={classNames(
                thumbClasses,
                'focus-visible:outline-none',
                thumbClassName,
              )}
            />
          ))
        ) : props.value ? (
          props.value.map((_el, i) => (
            <SliderPrimitive.Thumb
              key={i}
              aria-label={thumbAriaLabel}
              className={classNames(thumbClasses, thumbClassName)}
            />
          ))
        ) : (
          <SliderPrimitive.Thumb
            aria-label={thumbAriaLabel}
            className={classNames(thumbClasses, thumbClassName)}
          />
        )}
      </SliderPrimitive.Root>
    )
  },
)
Slider.displayName = SliderPrimitive.Root.displayName

export { Slider }
