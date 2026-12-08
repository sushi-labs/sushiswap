'use client'

import { Button, type ButtonProps } from '@sushiswap/ui'
import { usePathname } from 'next/navigation'
import { forwardRef } from 'react'

interface PathnameButton extends Omit<ButtonProps, 'variant'> {
  pathname: string
  active?: boolean
  activeVariant?: ButtonProps['variant']
}

export function isActivePathname(
  currentPathname: string,
  pathname: string,
): boolean {
  return (
    currentPathname === pathname ||
    currentPathname === pathname.replace('%3A', ':')
  )
}

export const PathnameButton = forwardRef<HTMLButtonElement, PathnameButton>(
  ({ pathname, active, activeVariant = 'secondary', ...props }, ref) => {
    const currentPathname = usePathname()
    const isActive = active ?? isActivePathname(currentPathname, pathname)

    return (
      <Button
        aria-current={isActive ? 'page' : undefined}
        {...props}
        ref={ref}
        variant={isActive ? activeVariant : 'ghost'}
      />
    )
  },
)

PathnameButton.displayName = 'PathnameButton'
