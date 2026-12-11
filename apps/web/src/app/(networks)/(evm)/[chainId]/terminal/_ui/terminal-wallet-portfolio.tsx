'use client'

import type { TerminalChainId } from '@sushiswap/graph-client/data-api'
import {
  Button,
  ClipboardController,
  IconButton,
  LinkInternal,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@sushiswap/ui'
import { NetworkIcon } from '@sushiswap/ui/icons/network-icon'
import { WalletIcon } from '@sushiswap/ui/icons/wallet-icon'
import { Check, Copy, LogOut } from 'lucide-react'
import { type ReactElement, useId, useRef, useState } from 'react'
import { AddressPortfolioPositions } from 'src/app/(networks)/_ui/user-portfolio/portfolio-positions'
import { PortfolioWalletTokensView } from 'src/app/(networks)/_ui/user-portfolio/portfolio-tokens/portfolio-wallet-tokens'
import { formatUSD, shortenAddress } from 'sushi'
import { type EvmAddress, getEvmChainById } from 'sushi/evm'
import { useTerminalPortfolio } from '../_lib/use-terminal-portfolio'
import { TerminalWithdrawDialog } from './terminal-withdraw-dialog'

export function TerminalWalletPortfolio({
  address,
  chainId,
  root,
  onDeposit,
  onDisconnect,
}: {
  address: EvmAddress
  chainId: TerminalChainId
  root: string
  onDeposit(): void
  onDisconnect(): void
}): ReactElement {
  const [open, setOpen] = useState(false)
  const [withdrawOpen, setWithdrawOpen] = useState(false)
  const portfolioRef = useRef<HTMLDivElement>(null)
  const balanceId = useId()
  const { data, isLoading, isError, refetch } = useTerminalPortfolio(
    chainId,
    address,
  )
  const totalUSD = data?.totalUSD
  const chain = getEvmChainById(chainId)

  function changeOpen(nextOpen: boolean): void {
    setOpen(nextOpen)
    if (nextOpen) void refetch({ cancelRefetch: false })
  }

  function deposit(): void {
    setOpen(false)
    onDeposit()
  }

  function withdraw(): void {
    setOpen(false)
    setWithdrawOpen(true)
  }

  function disconnect(): void {
    setOpen(false)
    onDisconnect()
  }

  return (
    <Popover open={open} onOpenChange={changeOpen}>
      <PopoverTrigger asChild>
        <Button
          size="sm"
          variant="secondary"
          aria-label="Terminal wallet options"
          aria-describedby={totalUSD != null ? balanceId : undefined}
        >
          <WalletIcon width={16} height={16} />
          <span
            id={balanceId}
            className="max-w-[72px] truncate tabular-nums sm:max-w-none"
          >
            {totalUSD != null ? formatUSD(totalUSD) : shortenAddress(address)}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        ref={portfolioRef}
        aria-label="Terminal wallet"
        align="end"
        sideOffset={12}
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          portfolioRef.current?.focus({ preventScroll: true })
        }}
        className="!w-[428px] max-w-[calc(100vw-16px)] !max-h-[min(704px,var(--radix-popover-content-available-height))] !overflow-y-auto overscroll-contain !rounded-3xl !p-0"
      >
        <div className="space-y-3 px-5 pb-2 pt-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <NetworkIcon chainId={chainId} width={32} height={32} />
              <div className="flex min-w-0 flex-col">
                <h2 className="font-medium">Terminal wallet</h2>
                <span className="truncate text-xs text-muted-foreground">
                  {chain.name}
                </span>
              </div>
            </div>
            <IconButton
              icon={LogOut}
              size="xs"
              variant="ghost"
              description="Sign out of Privy"
              name="Sign out of Privy"
              onClick={disconnect}
            />
          </div>
          <ClipboardController hideTooltip>
            {({ isCopied, setCopied }) => (
              <Button
                size="xs"
                variant="ghost"
                onClick={() => setCopied(address)}
                icon={isCopied ? Check : Copy}
                aria-label={
                  isCopied ? 'Address copied' : 'Copy terminal wallet address'
                }
              >
                {shortenAddress(address)}
              </Button>
            )}
          </ClipboardController>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={deposit}>
              Deposit
            </Button>
            <Button size="sm" variant="secondary" onClick={withdraw}>
              Withdraw
            </Button>
            <Button size="sm" variant="secondary" asChild>
              <LinkInternal
                href={`${root}/portfolio`}
                onClick={() => setOpen(false)}
              >
                View portfolio
              </LinkInternal>
            </Button>
          </div>
        </div>
        <Tabs defaultValue="tokens" className="pb-4">
          <div className="px-7">
            <TabsList variant="underline">
              <TabsTrigger value="tokens" variant="underline">
                Tokens
              </TabsTrigger>
              <TabsTrigger value="positions" variant="underline">
                Positions
              </TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="tokens">
            <PortfolioWalletTokensView
              data={data}
              isLoading={isLoading}
              isError={isError}
              showNetworkFilter={false}
            />
          </TabsContent>
          <TabsContent value="positions">
            <AddressPortfolioPositions
              address={address}
              chainId={chainId}
              refetchInterval={30_000}
            />
          </TabsContent>
        </Tabs>
      </PopoverContent>
      <TerminalWithdrawDialog
        address={address}
        chainId={chainId}
        open={withdrawOpen}
        onOpenChange={setWithdrawOpen}
      />
    </Popover>
  )
}
