'use client'
import type { L2BookParameters } from '@nktkas/hyperliquid'
import {
  Button,
  classNames,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  PerpsDialog,
  PerpsDialogContent,
  PerpsDialogDescription,
  PerpsDialogHeader,
  PerpsDialogInnerContent,
  PerpsDialogTitle,
  PerpsDialogTrigger,
  TextField,
} from '@sushiswap/ui'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { formatSize, useL2OrderBook } from 'src/lib/perps'
import { StatItem, TableButton } from '../../_common'
import {
  MARKET_SLIPPAGE_DENOMINATOR,
  useUserSettingsState,
} from '../../account-management'
import { useAssetState } from '../asset-state-provider'

export const SlippageStat = () => {
  return (
    <StatItem
      title={
        <HoverCard openDelay={0} closeDelay={0}>
          <HoverCardTrigger asChild tabIndex={0}>
            <span className="underline">Slippage</span>
          </HoverCardTrigger>
          <HoverCardContent
            forceMount
            side="top"
            className="!px-3 !bg-black/10 !py-2 max-w-[320px] whitespace-normal text-left text-xs"
          >
            <p>
              Average execution price compared to mid price based on current
              order book.
            </p>
          </HoverCardContent>
        </HoverCard>
      }
      value={<SlippageDialog />}
    />
  )
}

const SlippageDialog = () => {
  const [open, setOpen] = useState(false)
  const {
    state: { marketOrderSlippage, nSigFigs, mantissa },
    mutate: { setMarketOrderSlippage },
  } = useUserSettingsState()
  const {
    state: { activeAsset, asset, tradeSide, size },
  } = useAssetState()
  const { data: orderBook } = useL2OrderBook({
    assetString: activeAsset,
    nSigFigs: nSigFigs as L2BookParameters['nSigFigs'],
    mantissa,
  })
  const [localSlippage, setLocalSlippage] = useState(
    (marketOrderSlippage / MARKET_SLIPPAGE_DENOMINATOR).toFixed(2),
  )
  const estimatedPriceDiff = useMemo(() => {
    if (!orderBook || !size.base || Number(size.base) === 0) return '0'
    const midPrice = asset?.midPrice ?? '1'

    const est = Math.abs(
      (Number(tradeSide === 'long' ? orderBook.bestBid : orderBook.bestAsk) /
        Number(midPrice) -
        1) *
        100,
    )
    if (est < 0) return '0'
    try {
      return formatSize(est, 4)
    } catch {
      return '0'
    }
  }, [orderBook, tradeSide, asset, size])

  const onChange = useCallback((value: string) => {
    setLocalSlippage(value)
  }, [])

  useEffect(() => {
    if (localSlippage?.includes('.')) {
      const [, decimals] = localSlippage.split('.')
      if (decimals.length > 2) {
        onChange(Number(localSlippage).toFixed(2))
      }
    }
  }, [onChange, localSlippage])

  const isValidSlippage = useMemo(() => {
    const slippage = Number(localSlippage)
    return !Number.isNaN(slippage) && slippage >= 0 && slippage <= 100
  }, [localSlippage])

  const onConfirm = useCallback(() => {
    const slippage = Number(localSlippage) * MARKET_SLIPPAGE_DENOMINATOR
    setMarketOrderSlippage(slippage)
    setOpen(false)
  }, [localSlippage, setMarketOrderSlippage])

  const formattedSlippage = useMemo(
    () => (marketOrderSlippage / MARKET_SLIPPAGE_DENOMINATOR).toFixed(2),
    [marketOrderSlippage],
  )

  return (
    <PerpsDialog
      open={open}
      onOpenChange={(open) => {
        setOpen(open)
      }}
    >
      <PerpsDialogTrigger asChild>
        <TableButton>
          <div className="whitespace-nowrap">
            Est: {estimatedPriceDiff}% / Max: {formattedSlippage}%
          </div>
        </TableButton>
      </PerpsDialogTrigger>
      <PerpsDialogContent>
        <PerpsDialogHeader>
          <PerpsDialogTitle>Adjust Max Slippage</PerpsDialogTitle>
          <PerpsDialogDescription>
            Max slippage only affects market orders placed from the order form.
            Closing positions will use max slippage of 8% and market TP/SL
            orders will use max slippage of 10%.
          </PerpsDialogDescription>
        </PerpsDialogHeader>
        <PerpsDialogInnerContent>
          <div className="flex flex-col gap-6 text-sm">
            <div className="flex flex-col gap-4 text-sm">
              <div className="w-full border rounded-lg px-2 py-0 !text-sm border-[#FFFFFF1A] bg-transparent">
                <div className="flex items-center justify-between gap-2 max-h-[35px]">
                  <TextField
                    type="number"
                    variant="naked"
                    onValueChange={onChange}
                    value={localSlippage}
                    maxDecimals={2}
                    placeholder="0.0"
                    className={classNames('font-medium')}
                    unit="%"
                  />
                </div>
              </div>
            </div>

            <Button
              appearance="perps"
              disabled={!isValidSlippage}
              onClick={onConfirm}
              variant="perps-tertiary"
            >
              Confirm
            </Button>
          </div>
        </PerpsDialogInnerContent>
      </PerpsDialogContent>
    </PerpsDialog>
  )
}
