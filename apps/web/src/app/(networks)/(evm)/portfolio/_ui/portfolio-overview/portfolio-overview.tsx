'use client'

import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import { Button, Container, Tabs, TabsContent } from '@sushiswap/ui'
import { useQueryClient } from '@tanstack/react-query'
import { type ReactElement, useEffect, useState } from 'react'
import { SendTokenDialog } from 'src/app/(networks)/_ui/user-portfolio/portfolio-tokens/send-token-dialog'
import { usePortfolioWallet } from 'src/app/(networks)/_ui/user-portfolio/portfolio-tokens/use-portfolio-wallet'
import { isUnifiedSwapChainId } from 'src/lib/swap/unified-swap'
import { useHydratedChainId } from 'src/lib/wagmi/hooks/use-hydrated-chain-id'
import { useWalletConnection } from 'src/lib/wallet'
import { useAccounts } from 'src/lib/wallet/hooks/use-accounts'
import { EvmChainId } from 'sushi/evm'
import { isStellarChainId, StellarChainId } from 'sushi/stellar'
import { isSvmChainId, SvmChainId } from 'sushi/svm'
import { PortfolioActions } from '../portfolio-actions'
import {
  type PortfolioHoldingCurrency,
  PortfolioHoldings,
} from '../portfolio-holdings'
import {
  PortfolioActivityTab,
  PortfolioRecentActivity,
} from '../portfolio-recent-activity'
import { PortfolioValueChart } from '../portfolio-value-chart'
import { PortfolioVaultPositions } from '../portfolio-vault-positions'
import { PortfolioHeader } from './portfolio-header'
import { usePortfolioTabs } from './use-portfolio-tabs'

type PortfolioWalletAddress = AddressFor<PortfolioHoldingCurrency['chainId']>

export function PortfolioOverview(): ReactElement {
  const { evm, svm, stellar } = useAccounts()
  const { isRestoring } = useWalletConnection()
  const chainId = useHydratedChainId()
  const queryClient = useQueryClient()
  const wallets = {
    evmAddress: evm.address,
    svmAddress: svm.address,
    stellarAddress: stellar.address,
  }
  const address = evm.address ?? svm.address ?? stellar.address
  const walletCount = Object.values(wallets).filter(Boolean).length
  const wallet = usePortfolioWallet(wallets)
  const { tab, setTab, openTab, activePanel } = usePortfolioTabs()
  const [transfer, setTransfer] = useState<{
    currency: PortfolioHoldingCurrency
    from: PortfolioWalletAddress
  } | null>(null)
  const evmSwapChainId = isUnifiedSwapChainId(chainId)
    ? chainId
    : EvmChainId.ETHEREUM
  const swapChainId =
    evm.address || !address
      ? evmSwapChainId
      : svm.address
        ? SvmChainId.SOLANA
        : StellarChainId.STELLAR

  function getTransferWallet(
    currency: PortfolioHoldingCurrency,
  ): PortfolioWalletAddress | undefined {
    if (isSvmChainId(currency.chainId)) return svm.address
    if (isStellarChainId(currency.chainId)) return stellar.address
    return evm.address
  }

  function openTransfer(currency: PortfolioHoldingCurrency): void {
    const from = getTransferWallet(currency)
    if (from) setTransfer({ currency, from })
  }

  const canSendFromWallet =
    transfer && getTransferWallet(transfer.currency) === transfer.from
  useEffect(() => {
    if (!canSendFromWallet) setTransfer(null)
  }, [canSendFromWallet])

  async function refreshPortfolio(): Promise<void> {
    await Promise.all([
      wallet.refetch(),
      queryClient.invalidateQueries({
        queryKey: ['portfolio-value-history', wallets],
      }),
      queryClient.invalidateQueries({
        queryKey: ['portfolio-activity', wallets],
      }),
    ])
  }

  return (
    <Container
      maxWidth="screen-2xl"
      className="px-4 pb-8 pt-6 sm:px-8 lg:pb-12 lg:pt-7 xl:px-16"
    >
      <Tabs value={tab} onValueChange={setTab}>
        <PortfolioHeader
          address={address}
          walletCount={walletCount}
          isRestoring={isRestoring}
        >
          <PortfolioActions
            wallets={wallets}
            chainId={swapChainId}
            tokens={wallet.data?.tokens ?? []}
            isLoading={wallet.isLoading}
            isError={wallet.isError && !wallet.data}
            isRestoring={isRestoring}
            onSend={openTransfer}
          />
        </PortfolioHeader>

        {tab !== 'overview' && (
          <Button
            className="mt-4 hidden lg:inline-flex"
            size="sm"
            variant="ghost"
            icon={ArrowLeftIcon}
            onClick={() => openTab('overview')}
          >
            Back to overview
          </Button>
        )}

        <TabsContent
          ref={tab === 'overview' ? activePanel : undefined}
          value="overview"
          className="!mt-4"
        >
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]">
            <div className="grid min-w-0 gap-4">
              <PortfolioValueChart wallets={wallets} />
              <PortfolioHoldings
                wallet={wallet}
                onViewAll={() => openTab('tokens')}
                onSend={openTransfer}
              />
            </div>
            <div className="grid min-w-0 gap-4">
              <PortfolioVaultPositions
                account={evm.address}
                onViewAll={() => openTab('positions')}
              />
              <PortfolioRecentActivity wallets={wallets} />
            </div>
          </div>
        </TabsContent>
        <TabsContent
          ref={tab === 'tokens' ? activePanel : undefined}
          value="tokens"
          className="!mt-4"
        >
          <PortfolioHoldings wallet={wallet} onSend={openTransfer} />
        </TabsContent>
        <TabsContent
          ref={tab === 'positions' ? activePanel : undefined}
          value="positions"
          className="!mt-4"
        >
          <PortfolioVaultPositions account={evm.address} showAll />
        </TabsContent>
        <TabsContent
          ref={tab === 'activity' ? activePanel : undefined}
          value="activity"
          className="!mt-4"
        >
          <PortfolioActivityTab wallets={wallets} />
        </TabsContent>
      </Tabs>

      {transfer && canSendFromWallet && (
        <SendTokenDialog
          key={`${transfer.from}:${transfer.currency.id}`}
          currency={transfer.currency}
          open
          onOpenChange={(open) => {
            if (!open) setTransfer(null)
          }}
          onTransferConfirmed={refreshPortfolio}
        />
      )}
    </Container>
  )
}
