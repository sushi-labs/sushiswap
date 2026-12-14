'use client'

import { buttonVariants, LinkInternal } from '@sushiswap/ui'
import type { ReactElement } from 'react'
import { useUnifiedSwap } from 'src/lib/swap/unified-swap-context'

export function SwapAction({
  children,
}: {
  children: ReactElement
}): ReactElement {
  const href = useUnifiedSwap()?.getStartedHref
  if (!href) return children

  return (
    <LinkInternal
      href={href}
      prefetch={false}
      className={buttonVariants({ size: 'xl', className: 'mt-4 w-full' })}
    >
      Get Started
    </LinkInternal>
  )
}
