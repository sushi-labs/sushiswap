import type { PortfolioWalletToken } from '@sushiswap/graph-client/data-api'
import { DataTableVirtual, MobileTable } from '@sushiswap/ui'
import { Fragment, type ReactElement, useMemo } from 'react'
import { getPortfolioTokenCurrency } from 'src/app/(networks)/_ui/user-portfolio/portfolio-tokens/get-portfolio-token-currency'
import { getPortfolioSellHref } from 'src/app/(networks)/_ui/user-portfolio/portfolio-tokens/get-token-params'
import { getHoldingsColumns } from './columns'
import {
  PortfolioTokenActions,
  PortfolioTokenChange,
  PortfolioTokenLabel,
  PortfolioTokenValue,
} from './token-cells'
import type { PortfolioHolding, PortfolioHoldingCurrency } from './types'

export const DESKTOP_PREVIEW_SIZE = 5
const MOBILE_PREVIEW_SIZE = 4

export function PortfolioHoldingsTable({
  tokens,
  isPreview,
  onSend,
}: {
  tokens: PortfolioWalletToken[]
  isPreview: boolean
  onSend(currency: PortfolioHoldingCurrency): void
}): ReactElement {
  const rows = useMemo<PortfolioHolding[]>(
    () =>
      tokens.map((token) => {
        const currency = getPortfolioTokenCurrency(token)

        return {
          id: `${token.chainId}:${token.address}`,
          token,
          currency,
          swapHref: currency && getPortfolioSellHref(token, currency.isNative),
        }
      }),
    [tokens],
  )
  const columns = useMemo(() => getHoldingsColumns(onSend), [onSend])
  const desktopRows = isPreview ? rows.slice(0, DESKTOP_PREVIEW_SIZE) : rows
  const mobileRows = isPreview ? rows.slice(0, MOBILE_PREVIEW_SIZE) : rows

  return (
    <>
      <div className="hidden lg:block">
        <DataTableVirtual
          scrollMode="window"
          columns={columns}
          data={desktopRows}
          loading={false}
          state={{
            pagination: {
              pageIndex: 0,
              pageSize: Math.max(desktopRows.length, 1),
            },
          }}
          scrollClassName="!border-t-0 [&_td]:!w-auto [&_td:first-child]:max-w-0"
          thClassName="!h-7 !w-auto !px-2 !font-normal first:!w-[34%] first:!pl-0 last:!w-8 last:!pr-0"
          trClassName="relative isolate [&>td]:!h-[52px]"
          estimateSize={52}
          rowRenderer={(row, content) => (
            <Fragment key={row.original.id}>{content}</Fragment>
          )}
        />
      </div>
      <div className="lg:hidden">
        <MobileTable
          scrollMode="window"
          scrollClassName="!min-h-0 [&_[data-index]]:!pb-0 [&_[data-index]:last-child>div]:border-b-0"
          columns={columns}
          data={mobileRows}
          isLoading={false}
          sorting={[]}
          rowRenderer={({ original }) => (
            <div
              key={original.id}
              className="relative isolate flex min-h-[52px] items-center gap-2 border-b border-accent py-2 text-sm"
            >
              <PortfolioTokenLabel holding={original} showBalance />
              <div className="shrink-0 text-right tabular-nums">
                <PortfolioTokenValue value={original.token.amountUSD} />
                <PortfolioTokenChange
                  change={original.token.price24hChange}
                  showPeriod
                />
              </div>
              <PortfolioTokenActions holding={original} onSend={onSend} />
            </div>
          )}
        />
      </div>
    </>
  )
}
