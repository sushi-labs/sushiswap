'use client'
import { userFillsByTime } from '@nktkas/hyperliquid/api/info'
import {
  Button,
  classNames,
  PerpsDialog,
  PerpsDialogContent,
  PerpsDialogDescription,
  PerpsDialogHeader,
  PerpsDialogInnerContent,
  PerpsDialogTitle,
  PerpsDialogTrigger,
} from '@sushiswap/ui'
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  BUILDER_FEE_PERPS,
  formatPrice,
  formatTradeHistoryItem,
  getSizeAndPercentageFromInput,
  getSizeAndPercentageFromPercentageInput,
  getTextColorClass,
  hlHttpTransport,
  type UserPositionsItemType,
  useExecuteOrders,
  useMidPrice,
  useSymbolSplit,
} from 'src/lib/perps'
import { formatUnits, parseUnits } from 'viem'
import { useActiveAccountState } from '~evm/perps/active-account-provider'
import {
  CheckboxSetting,
  PercentageSlider,
  SizeInput,
  StatItem,
  TableButton,
} from '../_common'
import { useUserSettingsState } from '../account-management'
import { useAssetListState } from '../asset-selector'
import { PerpsChecker } from '../perps-checker'

export const MarketCloseDialog = ({
  positionToClose,
  trigger,
  isOpen,
  onOpenChange,
}: {
  positionToClose: UserPositionsItemType
  trigger?: ReactNode
  isOpen?: boolean
  onOpenChange?: (open: boolean) => void
}) => {
  const [open, setOpen] = useState(false)
  const [sizeSide, setSizeSide] = useState<'base' | 'quote'>('base')
  const [percentToClose, setPercentToClose] = useState(100)
  const {
    state: { quickCloseMarketPositionEnabled },
    mutate: { setQuickCloseMarketPositionEnabled, handleOpenPnLCard },
  } = useUserSettingsState()
  const initBase =
    positionToClose?.position?.szi?.split('-')?.[1] ||
    positionToClose?.position?.szi ||
    '0'
  const initQuote = Number.parseFloat(
    positionToClose?.position?.positionValue ?? '0',
  )
  const [sizeToClose, setSizeToClose] = useState<{
    base: string
    quote: string
  }>({
    base: initBase.toString() || '0',
    quote: initQuote.toString() || '0',
  })
  const { executeOrders, isPending } = useExecuteOrders()
  const {
    state: {
      assetListQuery: { data: assetListData, isLoading: assetListLoading },
    },
  } = useAssetListState()
  const { midPrice } = useMidPrice({
    assetString: positionToClose.position.coin,
  })
  const {
    state: { activeAddress: address },
  } = useActiveAccountState()

  const isControlled = isOpen !== undefined
  const resolvedOpen = isControlled ? isOpen : open

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (isControlled) {
        onOpenChange?.(nextOpen)
      } else {
        setOpen(nextOpen)
      }
    },
    [isControlled, onOpenChange],
  )

  const asset = useMemo(() => {
    if (!positionToClose || assetListLoading) return undefined
    const _asset = assetListData?.get?.(positionToClose.position.coin)
    if (!_asset) {
      throw new Error(
        `Asset data not available for ${positionToClose.position.coin}`,
      )
    }
    return _asset
  }, [assetListData, positionToClose, assetListLoading])

  const { baseSymbol } = useSymbolSplit({ asset })

  const handeleSetPercentToClose = useCallback(
    (val: number) => {
      if (!positionToClose || !asset || midPrice == null) {
        setSizeToClose({ base: '0', quote: '0' })
        setPercentToClose(100)
        return
      }

      const size = initBase
      try {
        const { baseSize, quoteSize, percentage } =
          getSizeAndPercentageFromPercentageInput({
            percentageInput: val,
            maxSize: size,
            priceUsd: midPrice ?? '0',
            decimals: asset.formatParseDecimals,
          })

        setSizeToClose({ base: baseSize, quote: quoteSize })
        setPercentToClose(percentage)
      } catch (e) {
        console.error('Error formatting size:', e)
        setSizeToClose({ base: '0', quote: '0' })
        setPercentToClose(val)
      }
    },
    [positionToClose, asset, midPrice, initBase],
  )

  const handleSetSizeToClose = useCallback(
    (value: string) => {
      if (!positionToClose || !asset) return

      const size = initBase
      try {
        const { baseSize, quoteSize, percentage } =
          getSizeAndPercentageFromInput({
            inputValue: value,
            sizeSide,
            maxSize: size,
            priceUsd: midPrice ?? '0',
            decimals: asset.formatParseDecimals,
          })
        setPercentToClose(percentage)

        setSizeToClose({
          base: sizeSide === 'base' ? value : baseSize,
          quote: sizeSide === 'quote' ? value : quoteSize,
        })
      } catch (e) {
        console.error('Error formatting size:', e)
        setSizeToClose({
          base: sizeSide === 'base' ? value : '0',
          quote: sizeSide === 'quote' ? value : '0',
        })
      }
    },
    [positionToClose, asset, sizeSide, midPrice, initBase],
  )

  const _sizeToClose = useMemo(() => {
    const maxSize = Math.abs(
      Number.parseFloat(positionToClose?.position?.szi ?? '0'),
    )

    if (!sizeToClose.base || Number.parseFloat(sizeToClose.base) === 0) {
      return maxSize.toString()
    }

    const baseSize = Number.parseFloat(sizeToClose.base)

    if (baseSize > maxSize) {
      return maxSize.toString()
    }

    return sizeToClose.base
  }, [positionToClose, sizeToClose.base])

  const orderData = useMemo(() => {
    if (!positionToClose || !asset) return null

    const position = positionToClose.position

    const _midPrice = parseUnits(midPrice ?? '0', asset?.formatParseDecimals)
    const adjustedPrice =
      positionToClose.side === 'A'
        ? (_midPrice * BigInt(108)) / BigInt(100) // 8% higher than market price for sell orders
        : (_midPrice * BigInt(92)) / BigInt(100) // 8% lower for buy orders

    //8% higher than market price for sell orders, 8% lower for buy orders to ensure fills
    const marketPrice = formatPrice(
      formatUnits(adjustedPrice, asset?.formatParseDecimals),
      asset?.decimals,
      asset?.marketType,
    )

    const order = {
      asset: position.coin,
      side:
        positionToClose.side === 'A' ? ('long' as const) : ('short' as const),
      price: marketPrice,
      size: _sizeToClose,
      reduceOnly: true,
      orderType: { limit: { timeInForce: 'FrontendMarket' as const } },
    }

    return {
      orders: [order],
      builder: {
        builderFee: BUILDER_FEE_PERPS,
      },
    }
  }, [positionToClose, midPrice, asset, _sizeToClose])

  const _handleOpenPnlCard = useCallback(async () => {
    if (!address) return
    const fills = await userFillsByTime(
      {
        transport: hlHttpTransport,
      },
      {
        user: address,
        startTime: Date.now() - 5000, // last 5 sec
        endTime: Date.now() + 5000, // next 5 sec to account for any delays
        reversed: true, //newest first
        aggregateByTime: true,
      },
    )
    const firstFill = fills?.[0]
    if (!firstFill || firstFill.coin !== positionToClose?.position?.coin) return
    const trade = formatTradeHistoryItem(firstFill, assetListData)
    handleOpenPnLCard(trade)
  }, [address, handleOpenPnLCard, assetListData, positionToClose])

  return (
    <PerpsDialog open={resolvedOpen} onOpenChange={handleOpenChange}>
      <PerpsDialogTrigger asChild>
        {trigger ? (
          trigger
        ) : (
          <TableButton disabled={isPending || !positionToClose}>
            Market
          </TableButton>
        )}
      </PerpsDialogTrigger>
      {/* dont autofocus the size input */}
      <PerpsDialogContent onOpenAutoFocus={(e) => e.preventDefault()}>
        <PerpsDialogHeader>
          <PerpsDialogTitle>Market Close</PerpsDialogTitle>
          <PerpsDialogDescription>
            Attempts to close the position immediately.
          </PerpsDialogDescription>
        </PerpsDialogHeader>
        <PerpsDialogInnerContent>
          <div className="flex flex-col gap-4 text-sm">
            <div className="flex flex-col gap-2 text-sm">
              <StatItem
                title="Size"
                value={
                  <p
                    className={classNames(
                      getTextColorClass(positionToClose?.side === 'A' ? 1 : -1),
                    )}
                  >
                    {_sizeToClose} {baseSymbol}
                  </p>
                }
              />
              <StatItem title="Price" value={'Market'} />
            </div>
            <SizeInput
              asset={asset}
              value={sizeToClose}
              onChange={handleSetSizeToClose}
              sizeSide={sizeSide}
              setSizeSide={setSizeSide}
              className="!px-2 text-sm !py-0"
            />
            <PercentageSlider
              value={percentToClose}
              onChange={handeleSetPercentToClose}
              disabled={isPending || !positionToClose}
            />
            <CheckboxSetting
              value={quickCloseMarketPositionEnabled}
              onChange={setQuickCloseMarketPositionEnabled}
              label="Don't show this again"
            />
            {/* connect checker not needed, wont be able to get here unless connected anyway */}
            <PerpsChecker.Legal size="default" variant="perps-tertiary">
              <PerpsChecker.EnableTrading
                size="default"
                variant="perps-tertiary"
              >
                <PerpsChecker.BuilderFee
                  size="default"
                  variant="perps-tertiary"
                >
                  <PerpsChecker.HyperReferral
                    size="default"
                    variant="perps-tertiary"
                  >
                    <Button
                      appearance="perps"
                      size="default"
                      variant="perps-tertiary"
                      onClick={() => {
                        if (!orderData) return
                        executeOrders(
                          { orderData },
                          {
                            onSuccess: async () => {
                              await _handleOpenPnlCard()
                              handleOpenChange(false)
                            },
                          },
                        )
                      }}
                      disabled={
                        isPending ||
                        !positionToClose ||
                        Number.parseFloat(_sizeToClose) === 0
                      }
                      loading={isPending}
                    >
                      Market Close
                    </Button>
                  </PerpsChecker.HyperReferral>
                </PerpsChecker.BuilderFee>
              </PerpsChecker.EnableTrading>
            </PerpsChecker.Legal>
          </div>
        </PerpsDialogInnerContent>
      </PerpsDialogContent>
    </PerpsDialog>
  )
}
