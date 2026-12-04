import type {
  UserTwapHistoryEvent,
  UserTwapSliceFillsEvent,
} from '@nktkas/hyperliquid/api/subscription'
import {
  Button,
  classNames,
  LinkInternal,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  useBreakpoint,
} from '@sushiswap/ui'
import { skipToken, useQuery } from '@tanstack/react-query'
import { usePathname } from 'next/navigation'
import { useMemo } from 'react'
import {
  useBalances,
  useFundingHistory,
  useOrderHistory,
  useTradeHistory,
  useUserActiveTwap,
  useUserBorrowLendInterest,
  useUserNonFundingLedgerUpdates,
  useUserOpenOrders,
  useUserPositions,
} from 'src/lib/perps'
import { ConnectButton } from 'src/lib/wagmi/components/connect-button'
import { useAccount } from 'src/lib/wallet'
import { useActiveAccountState } from '~evm/perps/active-account-provider'
import { TableButton } from '../_common'
import { PerpsCard } from '../_common/perps-card'
import { ExportCsvButton } from './export-csv-button'
import { TradeFilter } from './filters'
import { INTEREST_HISTORY_START_TIME } from './interest-table'
import {
  getViewAllHref,
  TRADE_TABLES_TABS,
  type TradeTablesTabValue,
  useTradeTables,
} from './trade-tables-provider'

export const TradeTables = ({ className }: { className?: string }) => {
  const { isLg } = useBreakpoint('lg')
  const {
    state: { activeTab, activeTwapTab },
    mutate: { setActiveTab },
  } = useTradeTables()
  const pathname = usePathname()
  const isPortfolio = pathname === '/perps/portfolio'

  const TABS = useMemo(() => {
    if (isPortfolio) {
      return TRADE_TABLES_TABS
    }
    return TRADE_TABLES_TABS.filter(
      (tab) => tab.value !== 'interest' && tab.value !== 'deposits-withdrawals',
    )
  }, [isPortfolio])

  const ExtraFilter = useMemo(
    () => TABS.find((tab) => tab.value === activeTab)?.extraFilter,
    [activeTab, TABS],
  )

  const MobileChildren = useMemo(
    () => TABS.find((tab) => tab.value === activeTab)?.mobileChildren,
    [activeTab, TABS],
  )

  const ActiveContent = useMemo(() => {
    return TABS.find((t) => t.value === activeTab)?.content
  }, [activeTab, TABS])
  const address = useAccount('evm')
  const {
    state: { activeAddress, activeAccount },
  } = useActiveAccountState()
  const { data: twapOrders } = useUserActiveTwap({ address: activeAddress })
  const { data: balances } = useBalances()
  const { data: userPositions } = useUserPositions()
  const { data: openOrders } = useUserOpenOrders({})
  const { data: tradeHistory } = useTradeHistory({ isViewAll: false })
  const { data: fundingHistory } = useFundingHistory({ isViewAll: false })
  const { data: orderHistory } = useOrderHistory({ isViewAll: false })
  const { data: interestHistory } = useUserBorrowLendInterest({
    address: activeAddress,
    startTime: INTEREST_HISTORY_START_TIME,
    enabled: activeTab === 'interest',
  })
  const { data: depositsWithdrawals } = useUserNonFundingLedgerUpdates({
    address: activeAddress,
    isVault: activeAccount?.type === 'vault',
    enabled: activeTab === 'deposits-withdrawals',
  })
  const { data: twapHistory } = useQuery<UserTwapHistoryEvent>({
    queryKey: ['useUserTwapHistory', activeAddress],
    queryFn: skipToken,
  })
  const { data: twapFillHistory } = useQuery<UserTwapSliceFillsEvent>({
    queryKey: ['useUserTwapFillHistory', activeAddress],
    queryFn: skipToken,
  })
  const balanceCount = useMemo(() => balances?.length ?? 0, [balances?.length])
  const positionCount = useMemo(
    () => userPositions?.length ?? 0,
    [userPositions?.length],
  )
  const openOrdersCount = useMemo(
    () => openOrders?.length ?? 0,
    [openOrders?.length],
  )
  const twapOrderCount = useMemo(
    () => twapOrders?.states.length ?? 0,
    [twapOrders?.states.length],
  )

  const tabNameRewrite = useMemo(() => {
    return TABS.map((tab) => {
      if (tab.value === 'balances') {
        return {
          value: tab.value,
          name: `Balances${balanceCount ? ` (${balanceCount})` : ''}`,
        }
      }
      if (tab.value === 'positions') {
        return {
          value: tab.value,
          name: `Positions${positionCount ? ` (${positionCount})` : ''}`,
        }
      }
      if (tab.value === 'open-orders') {
        return {
          value: tab.value,
          name: `Open Orders${openOrdersCount ? ` (${openOrdersCount})` : ''}`,
        }
      }
      if (tab.value === 'twap') {
        return {
          value: tab.value,
          name: `TWAP ${twapOrderCount ? ` (${twapOrderCount})` : ''}`,
        }
      }
      return tab
    })
  }, [balanceCount, positionCount, openOrdersCount, twapOrderCount, TABS])

  const viewAll = useMemo(() => {
    return getViewAllHref(activeTab === 'twap' ? activeTwapTab : activeTab)
  }, [activeTab, activeTwapTab])

  const hasRows = useMemo(() => {
    switch (activeTab) {
      case 'open-orders':
        return openOrdersCount > 0
      case 'trade-history':
        return tradeHistory.length > 0
      case 'funding-history':
        return fundingHistory.length > 0
      case 'order-history':
        return orderHistory.length > 0
      case 'interest':
        return Boolean(interestHistory?.length)
      case 'deposits-withdrawals':
        return Boolean(depositsWithdrawals?.length)
      case 'twap':
        if (activeTwapTab === 'history') {
          return Boolean(twapHistory?.history.length)
        }
        if (activeTwapTab === 'fill-history') {
          return Boolean(twapFillHistory?.twapSliceFills.length)
        }
        return false
      default:
        return false
    }
  }, [
    activeTab,
    activeTwapTab,
    openOrdersCount,
    tradeHistory.length,
    fundingHistory.length,
    orderHistory.length,
    interestHistory?.length,
    depositsWithdrawals?.length,
    twapHistory?.history.length,
    twapFillHistory?.twapSliceFills.length,
  ])

  return (
    <PerpsCard className={classNames('py-2', className ?? '')}>
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as TradeTablesTabValue)}
      >
        <div className="flex flex-wrap justify-between p-1 gap-2 pt-0">
          <PerpsCard rounded="full">
            <TabsList
              variant="perps-pill"
              className={classNames(
                '!px-0.5 !h-8 !bg-perps-muted/[.02] !max-w-[calc(100vw-36px)] hide-scrollbar overflow-x-auto overflow-y-hidden !rounded-full !border-transparent !justify-start',
              )}
              style={{
                // @dev: tailwind max-w not working on safari mobile
                maxWidth: 'calc(100vw - 20px)',
              }}
            >
              {tabNameRewrite?.map((tab) => (
                <TabsTrigger
                  variant="perps"
                  key={tab.value}
                  value={tab.value}
                  className="!px-1.5 !text-xs"
                  asChild
                >
                  <Button
                    appearance="perps"
                    size="xs"
                    variant={
                      activeTab === tab.value ? 'perps-secondary' : 'ghost'
                    }
                    className="!p-0 w-full col-span-1 capitalize !text-xs !rounded-full !border-0"
                  >
                    {tab.name}
                  </Button>
                </TabsTrigger>
              ))}
            </TabsList>
          </PerpsCard>

          <div className="items-center gap-2 whitespace-nowrap flex lg:max-w-fit justify-between w-full px-1">
            {(!isLg && activeTab === 'twap') ||
            activeTab === 'deposits-withdrawals' ? null : (
              <TradeFilter />
            )}
            <div className="flex items-center justify-end gap-4 text-sm lg:text-base">
              {MobileChildren ? (
                <div className="flex lg:hidden">
                  <MobileChildren />
                </div>
              ) : null}
              {ExtraFilter ? <ExtraFilter /> : null}
            </div>
          </div>
        </div>
        {TABS.map((tab) => (
          <TabsContent
            key={tab.value}
            value={tab.value}
            className="relative !mt-0"
          >
            {!address ? (
              <div className="absolute inset-0 backdrop-blur-sm z-10 select-none flex items-center justify-center rounded-md">
                <div>
                  <ConnectButton
                    appearance="perps"
                    namespace="evm"
                    variant="perps-default"
                  />
                </div>
              </div>
            ) : null}
            <div
              className={classNames(
                'py-2 !pt-0',
                tab.value !== 'twap'
                  ? 'min-h-[275px] max-h-[380px] hide-scrollbar overflow-y-auto'
                  : '',
              )}
            >
              <div>{ActiveContent ? <ActiveContent /> : null}</div>
            </div>
          </TabsContent>
        ))}
      </Tabs>
      {viewAll && activeAddress && hasRows ? (
        <div className="flex items-center gap-4 pl-2">
          <LinkInternal href={`${viewAll}/${activeAddress}`}>
            <TableButton className="text-xs">View All</TableButton>
          </LinkInternal>
          <ExportCsvButton
            address={activeAddress}
            className="text-xs"
            hasRows={hasRows}
            href={viewAll}
          />
        </div>
      ) : null}
    </PerpsCard>
  )
}
