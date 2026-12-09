'use client'

import { InformationCircleIcon } from '@heroicons/react/24/outline'
import {
  FormSection,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
  TextField,
  TextFieldDescription,
} from '@sushiswap/ui'
import { type ReactElement, useId, useState } from 'react'
import { FeeTierCard } from 'src/lib/components/fee-tier-card'
import {
  SUSHISWAP_V4_MAX_LP_FEE,
  SUSHISWAP_V4_MAX_TICK_SPACING,
  SUSHISWAP_V4_MIN_TICK_SPACING,
} from 'src/lib/pool/v4/sdk'
import {
  isValidV4FeeConfig,
  type V4FeeConfig,
} from 'src/lib/pool/v4/v4-pool-creation'
import { TICK_SPACINGS } from 'sushi/evm'
import { BASE_FEE_TIERS } from '../../_ui/fee-tier-config'

const presets = BASE_FEE_TIERS.map(({ value, subtitle }) => ({
  fee: value,
  tickSpacing: TICK_SPACINGS[value],
  description: subtitle,
}))

const tickSpacingExamples = [10, 60, 200]
// ETH has 18 decimals and USDC has 6. Tick -200,400 works for all three spacings.
const exampleLowerPrice = 1e12 * 1.0001 ** -200_400
const examplePriceFormat = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

function TickSpacingInfo(): ReactElement {
  return (
    <Popover>
      <PopoverTrigger
        type="button"
        aria-label="About tick spacing"
        className="-my-1 inline-flex size-6 items-center justify-center rounded-full text-muted-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink"
      >
        <InformationCircleIcon aria-hidden="true" className="size-4" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label="Tick spacing example"
        className="max-w-[calc(100vw-2rem)] space-y-3 overflow-y-auto text-sm"
      >
        <p>Smaller tick spacing lets you set a tighter price range.</p>
        <p>
          Suppose your ETH/USDC position has a lower limit near{' '}
          <strong>
            {examplePriceFormat.format(exampleLowerPrice)} USDC per ETH
          </strong>
          . The next available upper limit depends on the tick spacing.
        </p>
        <table className="w-full text-left text-xs tabular-nums">
          <thead className="text-muted-foreground">
            <tr>
              <th scope="col" className="pb-1 font-medium">
                Spacing
              </th>
              <th scope="col" className="pb-1 text-right font-medium">
                Upper limit
              </th>
              <th scope="col" className="pb-1 text-right font-medium">
                Price gap
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-accent">
            {tickSpacingExamples.map((spacing) => {
              const priceRatio = 1.0001 ** spacing
              return (
                <tr key={spacing}>
                  <th scope="row" className="py-1.5 font-medium">
                    {spacing} ticks
                  </th>
                  <td className="text-right">
                    {examplePriceFormat.format(exampleLowerPrice * priceRatio)}
                  </td>
                  <td className="text-right">
                    {((priceRatio - 1) * 100).toFixed(2)}%
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </PopoverContent>
    </Popover>
  )
}

function isSameConfig(
  a: V4FeeConfig | undefined,
  b: V4FeeConfig | undefined,
): boolean {
  return a?.fee === b?.fee && a?.tickSpacing === b?.tickSpacing
}

function parseCustomConfig(
  feePercent: string,
  tickSpacing: string,
): V4FeeConfig | undefined {
  if (
    !/^(?:\d+\.?\d{0,4}|\.\d{1,4})$/.test(feePercent) ||
    !/^\d+$/.test(tickSpacing)
  ) {
    return undefined
  }
  const config = {
    fee: Math.round(Number(feePercent) * 10_000),
    tickSpacing: Number(tickSpacing),
  }
  return isValidV4FeeConfig(config) ? config : undefined
}

interface SelectV4PoolConfigWidgetProps {
  config: V4FeeConfig | undefined
  setConfig(config: V4FeeConfig | undefined): void
  disabled: boolean
}

export function SelectV4PoolConfigWidget({
  config,
  setConfig,
  disabled,
}: SelectV4PoolConfigWidgetProps): ReactElement {
  const id = useId()
  const [draft, setDraft] = useState<{
    fee: string
    tickSpacing: string
    config: V4FeeConfig | undefined
  }>()
  const isPresetConfig = presets.some((preset) => isSameConfig(preset, config))
  const currentDraft =
    draft && isSameConfig(draft.config, config) ? draft : undefined
  const customConfig = isPresetConfig ? undefined : config
  const customFee =
    currentDraft?.fee ?? (customConfig ? String(customConfig.fee / 10_000) : '')
  const customTickSpacing =
    currentDraft?.tickSpacing ??
    (customConfig ? String(customConfig.tickSpacing) : '')
  const isCustom = Boolean(currentDraft || customConfig)

  function onCustomChange(fee: string, tickSpacing: string): void {
    const config = parseCustomConfig(fee, tickSpacing)
    setDraft({ fee, tickSpacing, config })
    setConfig(config)
  }

  return (
    <FormSection
      title="Fee tier"
      description="The swap fee applies to each trade. Tick spacing controls how precisely you can set your price range."
    >
      <fieldset
        disabled={disabled}
        className="flex flex-col gap-4 disabled:opacity-40"
      >
        <div className="grid grid-cols-2 gap-4">
          {presets.map(({ fee, tickSpacing, description }) => (
            <FeeTierCard
              key={fee}
              fee={fee}
              description={`${description} Tick spacing ${tickSpacing}.`}
              disabled={disabled}
              selected={!isCustom && isSameConfig(config, { fee, tickSpacing })}
              onSelect={() => {
                setDraft(undefined)
                setConfig({ fee, tickSpacing })
              }}
            />
          ))}
          <div className="col-span-2 grid">
            <FeeTierCard
              fee="custom"
              description="Choose the swap fee and tick spacing independently."
              disabled={disabled}
              selected={isCustom}
              onSelect={() => {
                if (!isCustom) onCustomChange('', '')
              }}
            />
          </div>
        </div>
        {isCustom && (
          <div className="rounded-2xl border border-accent p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor={`${id}-fee`}>Swap fee</Label>
                <TextField
                  id={`${id}-fee`}
                  aria-describedby={`${id}-fee-description`}
                  variant="outline"
                  type="number"
                  inputMode="decimal"
                  placeholder="0.3"
                  unit="%"
                  value={customFee}
                  onValueChange={(value) =>
                    onCustomChange(value, customTickSpacing)
                  }
                  testdata-id="custom-fee-input"
                />
                <TextFieldDescription id={`${id}-fee-description`}>
                  {`Liquidity providers earn a share of this fee while their positions are in range. Enter 0–${SUSHISWAP_V4_MAX_LP_FEE / 10_000}% with up to 4 decimal places.`}
                </TextFieldDescription>
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-1">
                  <Label htmlFor={`${id}-spacing`}>Tick spacing</Label>
                  <TickSpacingInfo />
                </div>
                <TextField
                  id={`${id}-spacing`}
                  aria-describedby={`${id}-spacing-description`}
                  variant="outline"
                  type="number"
                  inputMode="numeric"
                  placeholder="60"
                  value={customTickSpacing}
                  onValueChange={(value) => onCustomChange(customFee, value)}
                  testdata-id="custom-tick-spacing-input"
                />
                <TextFieldDescription id={`${id}-spacing-description`}>
                  {`Sets the gap between prices you can use as range limits. Enter a whole number from ${SUSHISWAP_V4_MIN_TICK_SPACING} to ${SUSHISWAP_V4_MAX_TICK_SPACING.toLocaleString('en-US')}.`}
                </TextFieldDescription>
              </div>
            </div>
          </div>
        )}
      </fieldset>
    </FormSection>
  )
}
