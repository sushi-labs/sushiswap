'use client'

import { Cog6ToothIcon } from '@heroicons/react/24/outline'
import { SlippageToleranceStorageKey, TTLStorageKey } from '@sushiswap/hooks'
import {
  Button,
  Card,
  CardCurrencyAmountItem,
  CardGroup,
  CardLabel,
  IconButton,
  Message,
  SettingsModule,
  SettingsOverlay,
  Slider,
  Widget,
  WidgetAction,
  WidgetDescription,
  WidgetFooter,
  WidgetHeader,
  WidgetTitle,
} from '@sushiswap/ui'
import type { FC, ReactNode } from 'react'
import { getDefaultTTL } from 'src/lib/wagmi/hooks/utils/hooks/use-transaction-deadline'
import { type Amount, ZERO } from 'sushi'
import type { EvmChainId, EvmCurrency } from 'sushi/evm'
import { usePoolPosition } from '../../../_common/ui/pool-position-provider'

interface RemoveSectionWidgetProps {
  isFarm: boolean
  chainId: EvmChainId
  percentage: string
  token0: EvmCurrency
  token1: EvmCurrency
  token0Minimum?: Amount<EvmCurrency>
  token1Minimum?: Amount<EvmCurrency>
  setPercentage(percentage: string): void
  children: ReactNode
}

export const RemoveSectionWidget: FC<RemoveSectionWidgetProps> = ({
  chainId,
  percentage,
  setPercentage,
  token0Minimum,
  token1Minimum,
  children,
}) => {
  const { balance } = usePoolPosition()

  return (
    <Widget id="removeLiquidity" variant="empty">
      <WidgetHeader>
        <WidgetTitle>Remove Liquidity</WidgetTitle>
        <WidgetDescription>
          Trade in your LP tokens to receive your underlying tokens
        </WidgetDescription>
        <WidgetAction variant="empty">
          <SettingsOverlay
            options={{
              slippageTolerance: {
                storageKey: SlippageToleranceStorageKey.RemoveLiquidity,
                title: 'Remove Liquidity Slippage',
              },
              transactionDeadline: {
                storageKey: TTLStorageKey.RemoveLiquidity,
                defaultValue: getDefaultTTL(chainId).toString(),
              },
            }}
            modules={[
              SettingsModule.SlippageTolerance,
              SettingsModule.TransactionDeadline,
            ]}
          >
            <IconButton
              size="sm"
              name="Settings"
              icon={Cog6ToothIcon}
              variant="ghost"
            />
          </SettingsOverlay>
        </WidgetAction>
      </WidgetHeader>
      {balance?.eq(ZERO) ? (
        <Message variant="warning" size="sm" className="mb-4">
          No LP tokens found. Are you sure you unstaked your LP tokens?
        </Message>
      ) : null}
      <div
        className={balance?.eq(ZERO) ? 'opacity-40 pointer-events-none' : ''}
      >
        <div className="flex flex-col gap-6">
          <Card variant="outline" className="p-6 !bg-muted">
            <div className="flex justify-between gap-4">
              <div>
                <h1 className="py-1 text-3xl text-primary">{percentage}%</h1>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  fullWidth
                  variant={percentage === '25' ? 'default' : 'ghost'}
                  onClick={() => setPercentage('25')}
                  testId="remove-liquidity-25"
                >
                  25%
                </Button>
                <Button
                  size="sm"
                  fullWidth
                  variant={percentage === '50' ? 'default' : 'ghost'}
                  onClick={() => setPercentage('50')}
                  testId="remove-liquidity-50"
                >
                  50%
                </Button>
                <Button
                  size="sm"
                  fullWidth
                  variant={percentage === '75' ? 'default' : 'ghost'}
                  onClick={() => setPercentage('75')}
                  testId="remove-liquidity-75"
                >
                  75%
                </Button>
                <Button
                  size="sm"
                  fullWidth
                  variant={percentage === '100' ? 'default' : 'ghost'}
                  onClick={() => setPercentage('100')}
                  testId="remove-liquidity-max"
                >
                  MAX
                </Button>
              </div>
            </div>
            <div className="px-1 pt-2 pb-3">
              <Slider
                value={[Math.max(1, Number(percentage))]}
                onValueChange={([value]) => setPercentage(String(value))}
                thumbAriaLabel="Liquidity to remove (%)"
                min={1}
                max={100}
                step={1}
                className="cursor-pointer"
                trackClassName="!bg-secondary"
              />
            </div>
          </Card>
          <Card variant="outline" className="p-6 !bg-muted">
            <CardGroup>
              <CardLabel>You&apos;ll receive at least:</CardLabel>
              <CardCurrencyAmountItem amount={token0Minimum} />
              <CardCurrencyAmountItem amount={token1Minimum} />
            </CardGroup>
          </Card>
        </div>
        <WidgetFooter>{children}</WidgetFooter>
      </div>
    </Widget>
  )
}
