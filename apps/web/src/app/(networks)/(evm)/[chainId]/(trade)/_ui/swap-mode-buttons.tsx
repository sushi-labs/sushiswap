'use client'

import { ChevronDownIcon } from '@heroicons/react/24/outline'
import {
  Button,
  buttonVariants,
  classNames,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@sushiswap/ui'
import Link from 'next/link'
import { useParams, usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { isActivePathname, PathnameButton } from 'src/app/_ui/pathname-button'
import { isLifiXSwapSupportedChainId, isSupportedChainId } from 'src/config'
import { isCowLimitChainId } from 'src/lib/swap/cow/chains'
import { isNearIntentsChainId } from 'src/lib/swap/near-intents'
import { isTwapSupportedChainId } from 'src/lib/swap/twap/supported-chain-ids'
import { useUnifiedSwap } from 'src/lib/swap/unified-swap-context'
import { type ChainId, getChainById } from 'sushi'
import { isStellarChainId } from 'sushi/stellar'

const ADVANCED_MODES: readonly {
  segment: string
  label: string
  protocol: 'cow' | 'twap'
  hideWhenUnsupported?: boolean
}[] = [
  { segment: 'limit', label: 'Limit', protocol: 'cow' },
  {
    segment: 'limit-legacy',
    label: 'Limit (Legacy)',
    protocol: 'twap',
    hideWhenUnsupported: true,
  },
  { segment: 'dca', label: 'DCA', protocol: 'twap' },
  { segment: 'stop-loss', label: 'Stop Loss', protocol: 'twap' },
  { segment: 'take-profit', label: 'Take Profit', protocol: 'twap' },
]

function modeButtonClassName(active: boolean): string {
  return classNames(
    '!rounded-2xl border border-accent disabled:!opacity-100',
    active
      ? 'bg-control text-primary'
      : 'bg-muted text-muted-foreground dark:bg-control',
  )
}

const SwapModeButton = ({
  isSupported,
  path,
  prefetch,
  active,
  children,
  menuItem = false,
}: {
  isSupported: boolean
  path: string
  prefetch?: boolean
  active: boolean
  children: ReactNode
  menuItem?: boolean
}) => {
  const embedded = useUnifiedSwap()?.embedded
  const className = menuItem
    ? classNames(
        'w-full !rounded-2xl border border-transparent',
        active
          ? 'bg-background text-primary dark:bg-muted'
          : 'text-muted-foreground hover:bg-muted',
      )
    : modeButtonClassName(active)

  if (embedded && active) {
    return (
      <Button
        variant="blank"
        className={className}
        aria-current="page"
        disabled
      >
        {children}
      </Button>
    )
  }

  if (isSupported) {
    return (
      <Link
        href={path}
        prefetch={prefetch}
        aria-current={active ? 'page' : undefined}
        className={buttonVariants({
          variant: 'blank',
          className: classNames('justify-start', className),
        })}
      >
        {children}
      </Link>
    )
  }

  return (
    <HoverCard>
      <HoverCardTrigger asChild>
        <PathnameButton
          pathname={path}
          active={active}
          activeVariant="blank"
          size="default"
          disabled
          className={classNames('cursor-not-allowed justify-start', className)}
        >
          {children}
        </PathnameButton>
      </HoverCardTrigger>
      <HoverCardContent className="!px-3 !py-1.5 text-xs">
        Not supported on this network
      </HoverCardContent>
    </HoverCard>
  )
}

function isSwapModeChainId(chainId: number): chainId is ChainId {
  return (
    isSupportedChainId(chainId) ||
    isCowLimitChainId(chainId) ||
    isStellarChainId(chainId) ||
    isLifiXSwapSupportedChainId(chainId) ||
    isNearIntentsChainId(chainId)
  )
}

export const SwapModeButtons = ({
  chainId: chainIdProp,
  activePathname,
}: {
  chainId?: number
  activePathname?: string
}) => {
  const { chainId: paramsChainId } = useParams<{ chainId?: string }>()
  const chainId = chainIdProp ?? Number(paramsChainId)
  const detectedPathname = usePathname()
  const getStartedHref = useUnifiedSwap()?.getStartedHref
  const pathname = activePathname ?? detectedPathname

  if (!isSwapModeChainId(chainId)) {
    return null
  }

  const supportedProtocols = {
    cow: isCowLimitChainId(chainId),
    twap: isTwapSupportedChainId(chainId),
  }
  const advancedSupported = ADVANCED_MODES.some(
    ({ protocol }) => supportedProtocols[protocol],
  )
  const chain = getChainById(chainId)
  const basePath = `/${chain.key}`
  const activeSegment = pathname.split('/')[2]
  const activeAdvancedMode = ADVANCED_MODES.find(
    ({ segment }) => segment === activeSegment,
  )
  const advancedTrigger = (
    <Button
      size="default"
      variant="blank"
      disabled={!advancedSupported}
      className={classNames(
        'flex items-center gap-1',
        modeButtonClassName(Boolean(activeAdvancedMode)),
      )}
    >
      {activeAdvancedMode?.label ?? 'Advanced'}
      <ChevronDownIcon className="w-4 h-4" />
    </Button>
  )

  return (
    <div className="flex items-center justify-between w-full">
      <div className="flex gap-2 flex-wrap">
        <SwapModeButton
          isSupported={isSupportedChainId(chainId) || isStellarChainId(chainId)}
          path={getStartedHref ?? `${basePath}/swap`}
          prefetch={getStartedHref ? false : undefined}
          active={isActivePathname(pathname, `${basePath}/swap`)}
        >
          Swap
        </SwapModeButton>

        <HoverCard openDelay={150}>
          <HoverCardTrigger asChild>
            {advancedSupported ? (
              advancedTrigger
            ) : (
              <span className="inline-flex">{advancedTrigger}</span>
            )}
          </HoverCardTrigger>
          {advancedSupported ? (
            <HoverCardContent
              sideOffset={4}
              className="!p-2 text-left"
              align="start"
            >
              <div className="flex flex-col gap-0.5">
                {ADVANCED_MODES.map(
                  ({ segment, label, protocol, hideWhenUnsupported }) => {
                    const isSupported = supportedProtocols[protocol]
                    if (hideWhenUnsupported && !isSupported) return null

                    const path = `${basePath}/${segment}`
                    const active = isActivePathname(pathname, path)
                    return (
                      <SwapModeButton
                        key={segment}
                        isSupported={isSupported}
                        path={path}
                        active={active}
                        menuItem
                      >
                        {label}
                      </SwapModeButton>
                    )
                  },
                )}
              </div>
            </HoverCardContent>
          ) : (
            <HoverCardContent className="!px-3 !py-1.5 text-xs">
              Not supported on this network
            </HoverCardContent>
          )}
        </HoverCard>
      </div>
    </div>
  )
}
