'use client'

import { classNames, Navigation } from '@sushiswap/ui'
import { SushiIcon } from '@sushiswap/ui/icons/sushi-icon'
import { SushiWithTextIcon } from '@sushiswap/ui/icons/sushi-with-text-icon'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { headerElements } from 'src/app/_common/header-elements'
import { SushiNavigationDropdown } from 'src/app/_common/navigation'
import { type ChainId, getChainById } from 'sushi'
import { GlobalSearch } from './global-search/global-search'

interface HeaderShellProps {
  chainId: ChainId
  rightElement: ReactNode
  includeOnramper?: boolean
  position?: 'fixed' | 'static'
  variant?: 'default' | 'transparent'
}

function getActiveHeaderHref(pathname: string, chainId: ChainId): string {
  const [, , section, page] = pathname.split('/')
  const chainPath = `/${getChainById(chainId).key}`

  if (
    [
      'swap',
      'cross-chain-swap',
      'limit',
      'limit-legacy',
      'dca',
      'stop-loss',
      'take-profit',
    ].includes(section)
  ) {
    return `${chainPath}/swap`
  }
  if (
    ['pool', 'migrate', 'legacy-positions'].includes(section) ||
    (section === 'explore' && ['pools', 'blade-pools'].includes(page))
  ) {
    return `${chainPath}/explore/pools`
  }
  if (
    section === 'vaults' ||
    section === 'terminal' ||
    section === 'launchpad'
  ) {
    return `${chainPath}/${section}`
  }
  return pathname.replace(/\/$/, '')
}

export function HeaderShell({
  chainId,
  rightElement,
  includeOnramper,
  position = 'fixed',
  variant = 'default',
}: HeaderShellProps) {
  const activeHref = getActiveHeaderHref(usePathname(), chainId)
  const content = (
    <>
      <div
        className={classNames(
          'hidden lg:flex justify-between items-center px-1 h-14 flex-shrink-0',
          variant === 'default' && 'bg-background',
        )}
      >
        <SushiNavigationDropdown className="!px-2">
          <SushiWithTextIcon width={90} />
        </SushiNavigationDropdown>
      </div>
      <div
        className={classNames(
          'flex lg:hidden justify-between items-center pl-4',
          variant === 'default' && 'bg-background',
        )}
      >
        <SushiNavigationDropdown>
          <SushiIcon width={24} height={24} />
        </SushiNavigationDropdown>
      </div>
      <Navigation
        className={classNames(
          '!px-1  !z-[unset]',
          variant === 'transparent' && '!bg-[unset] dark:!bg-[unset]',
        )}
        hideSushiDropdown
        activeHref={activeHref}
        leftElements={headerElements({
          chainId,
          activeHref,
          includeOnramper,
          menuButtonVariant: 'ghost',
        })}
        rightElement={
          <>
            <GlobalSearch />
            {rightElement}
          </>
        }
      />
    </>
  )

  if (position === 'static') {
    return <div className="w-full h-[56px] flex">{content}</div>
  }

  return (
    <div className="w-full h-[56px] z-20">
      <div className="fixed w-full flex z-20">{content}</div>
    </div>
  )
}
