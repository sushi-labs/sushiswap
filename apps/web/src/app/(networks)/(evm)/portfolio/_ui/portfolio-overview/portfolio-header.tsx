import { CheckIcon, DocumentDuplicateIcon } from '@heroicons/react/24/outline'
import type { GetPortfolioWallet } from '@sushiswap/graph-client/data-api'
import {
  Button,
  ClipboardController,
  TabsList,
  TabsTrigger,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@sushiswap/ui'
import type { ReactElement, ReactNode } from 'react'
import { getDisplayAddress } from 'src/lib/wallet/get-display-address'
import { shortenAddress } from 'sushi'
import { PortfolioCurrencySelector } from './portfolio-currency-selector'

const PORTFOLIO_TABS = [
  { id: 'overview', title: 'Overview' },
  { id: 'tokens', title: 'Tokens' },
  { id: 'positions', title: 'Positions' },
  { id: 'activity', title: 'Activity' },
] as const

export function PortfolioHeader({
  address,
  walletCount,
  isRestoring,
  children,
}: {
  address: GetPortfolioWallet[keyof GetPortfolioWallet]
  walletCount: number
  isRestoring: boolean
  children: ReactNode
}): ReactElement {
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_auto]">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight lg:text-[2.75rem] lg:leading-tight">
          Portfolio
        </h1>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
          {walletCount > 1 ? (
            <p className="text-sm text-muted-foreground">
              {walletCount} connected wallets
            </p>
          ) : address ? (
            <ClipboardController hideTooltip>
              {({ isCopied, setCopied }) => (
                <TooltipProvider delayDuration={0} disableHoverableContent>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        size="xs"
                        variant="blank"
                        className="!px-0 text-muted-foreground"
                        aria-label={
                          isCopied ? 'Address copied' : 'Copy wallet address'
                        }
                        onClick={() => setCopied(getDisplayAddress(address))}
                      >
                        {shortenAddress(getDisplayAddress(address))}
                        {isCopied ? (
                          <CheckIcon className="size-3.5" />
                        ) : (
                          <DocumentDuplicateIcon className="size-3.5" />
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                      {isCopied ? 'Copied!' : 'Copy'}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </ClipboardController>
          ) : (
            <p className="text-sm text-muted-foreground">
              {isRestoring
                ? 'Connecting wallet…'
                : 'Connect a wallet to view your portfolio.'}
            </p>
          )}

          <PortfolioCurrencySelector
            address={address}
            isRestoring={isRestoring}
          />
        </div>
      </div>

      <TabsList
        variant="underline"
        aria-label="Portfolio sections"
        className="!justify-between !gap-2 lg:!hidden"
      >
        {PORTFOLIO_TABS.map(({ id, title }) => (
          <TabsTrigger
            key={id}
            value={id}
            variant="underline"
            className="!px-1 !py-2 text-sm"
          >
            {title}
          </TabsTrigger>
        ))}
      </TabsList>
      {children}
    </div>
  )
}
