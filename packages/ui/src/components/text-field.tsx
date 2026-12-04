'use client'

import type { VariantProps } from 'class-variance-authority'
import classNames from 'classnames'
import * as React from 'react'
import type { IconComponent } from '../types'
import { useUIAppearance } from '../ui-appearance'
import { buttonIconVariants } from './button'
import { textFieldVariants } from './text-field-variants'

const inputRegex = /^\d*(?:\\[.])?\d*$/ // match escaped "." characters via in a non-capturing group
const signedInputRegex = /^-?\d*(?:\\[.])?\d*$/ // as above, but allows a leading minus
const escapeRegExp = (string: string) =>
  string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') // $& means the whole matched string

const percentInputProps: Partial<React.InputHTMLAttributes<HTMLInputElement>> =
  {
    placeholder: '0',
    pattern: '^[0-9]*$',
    inputMode: 'decimal',
    maxLength: 3,
  }

type InputType = 'text' | 'number' | 'percent'

interface TextFieldBaseProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>,
    Omit<VariantProps<typeof textFieldVariants>, 'appearance' | 'isError'> {
  isError?: boolean
  id?: string
  icon?: IconComponent
  iconProps?: Omit<React.ComponentProps<'svg'>, 'width' | 'height'>
  unit?: string
  wrapperClassName?: string
  /** Allow a leading minus for negative values (only applies to `type="number"`). */
  allowNegative?: boolean
}

interface TextFieldDynamicProps<T extends InputType> {
  type: T
  textType?: T extends 'text'
    ? React.HTMLInputTypeAttribute & ('text' | 'password')
    : never
  maxDecimals?: T extends 'number' ? number : never
  onValueChange?(val: string): void
}

export type TextFieldProps<T extends InputType> = TextFieldBaseProps &
  TextFieldDynamicProps<T>

const isTypeText = (type: InputType): type is 'text' => type === 'text'
const isTypeNumber = (type: InputType): type is 'number' => type === 'number'
const isTypePercent = (type: InputType): type is 'percent' => type === 'percent'

const Component = <T extends InputType>(
  {
    icon: Icon,
    iconProps,
    unit,
    variant,
    className,
    type,
    textType,
    onChange,
    maxDecimals,
    size,
    onValueChange,
    isError,
    wrapperClassName,
    allowNegative,
    ...props
  }: TextFieldProps<T>,
  ref: React.ForwardedRef<HTMLInputElement>,
) => {
  const appearance = useUIAppearance()
  const _onChange: React.InputHTMLAttributes<HTMLInputElement>['onChange'] = (
    e,
  ) => {
    const nextUserInput = e.target.value
    if (typeof nextUserInput === 'undefined') {
      return
    }

    if (isTypeNumber(type)) {
      const val = `${nextUserInput}`.replace(/,/g, '.')
      if (onValueChange && val === '') onValueChange('')

      const regex = allowNegative ? signedInputRegex : inputRegex
      if (regex.test(escapeRegExp(val))) {
        if (maxDecimals !== undefined && val?.includes('.')) {
          const [, decimals] = val.split('.')
          if (onValueChange && decimals.length <= maxDecimals) {
            onValueChange(val)
          }
        } else {
          if (onValueChange) onValueChange(val)
        }
      }
    } else if (isTypeText(type) && onValueChange) {
      onValueChange(nextUserInput)
    } else if (isTypePercent(type)) {
      const _nextUserInput = nextUserInput.replace(/,/g, '.').replace(/%/g, '')
      if (
        _nextUserInput === '' ||
        inputRegex.test(escapeRegExp(_nextUserInput))
      ) {
        if (onValueChange) onValueChange(_nextUserInput)
      }
    }

    if (onChange) {
      onChange(e)
    }
  }

  return (
    <div
      className={classNames(
        'group relative flex items-center justify-between w-full',
        wrapperClassName ?? '',
      )}
    >
      {Icon ? (
        <Icon
          {...iconProps}
          className={buttonIconVariants({
            className: classNames(
              'text-muted-foreground absolute left-3',
              iconProps?.className,
            ),
          })}
        />
      ) : null}
      <input
        onChange={_onChange}
        className={textFieldVariants({
          appearance,
          isError: isError ? 'yes' : 'no',
          variant,
          size,
          hasIcon: Icon ? 'yes' : 'no',
          hasUnit: unit ? 'yes' : 'no',
          className: classNames(
            className,
            'flex-grow flex-1 !outline-none !ring-0',
          ),
        })}
        ref={ref}
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck="false"
        autoComplete="off"
        type={textType}
        {...(isTypeNumber(type) && {
          placeholder: appearance === 'perps' ? '0.0' : '0.00',
        })}
        {...(isTypePercent(type) && percentInputProps)}
        {...props}
      />
      {unit ? (
        <div
          className={textFieldVariants({
            appearance,
            isError: isError ? 'yes' : 'no',
            variant,
            size,
            className: 'text-muted-foreground rounded-l-none !w-[unset]',
          })}
        >
          {unit}
        </div>
      ) : null}
    </div>
  )
}

const TextField = React.forwardRef(Component)
TextField.displayName = 'TextField'

const TextFieldDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => {
  return (
    <p
      ref={ref}
      className={classNames('text-sm text-muted-foreground', className)}
      {...props}
    />
  )
})
TextFieldDescription.displayName = 'TextFieldDescription'

export {
  TextField,
  type TextFieldBaseProps,
  TextFieldDescription,
  textFieldVariants,
}
