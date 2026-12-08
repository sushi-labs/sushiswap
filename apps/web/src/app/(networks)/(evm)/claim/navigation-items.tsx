'use client'

import { buttonVariants, LinkInternal } from '@sushiswap/ui'
import { usePathname } from 'next/navigation'
import { isActivePathname } from 'src/app/_ui/pathname-button'

export function NavigationItems() {
  const pathname = usePathname()
  const className = buttonVariants({
    variant: 'ghost',
    size: 'sm',
    className: 'aria-[current=page]:bg-muted',
  })

  return (
    <>
      <LinkInternal
        id="fees"
        className={className}
        aria-current={isActivePathname(pathname, '/claim') ? 'page' : undefined}
        testdata-id="fees-button"
        shallow={true}
        scroll={false}
        href="/claim"
      >
        <span>💰</span>
        <span>
          Fees <sup>v3</sup>
        </span>
      </LinkInternal>
      <LinkInternal
        id="rewards"
        className={className}
        aria-current={
          isActivePathname(pathname, '/claim/rewards') ? 'page' : undefined
        }
        testdata-id="rewards-button"
        shallow={true}
        scroll={false}
        href="/claim/rewards"
      >
        <span>🍣</span>
        <span>
          Rewards <sup>v3</sup>
        </span>
      </LinkInternal>
    </>
  )
}
