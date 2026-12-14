'use client'
import { ChevronDownIcon } from '@heroicons/react/20/solid'
import type { TerminalChainId } from '@sushiswap/graph-client/data-api'
import {
  Currency,
  classNames,
  Tabs,
  TabsList,
  TabsTrigger,
  TextField,
  Toggle,
  ToggleGroup,
} from '@sushiswap/ui'
import { TokenSelector } from 'src/lib/wagmi/components/token-selector/token-selector'
import type { EvmCurrency } from 'sushi/evm'
import { TerminalSearch } from '../_ui/terminal-search'
import { terminalTabList, terminalTabTrigger } from '../_ui/terminal-styles'

export const intervals = [
  { key: 'FIVE_MINUTES', label: '5m' },
  { key: 'ONE_HOUR', label: '1h' },
  { key: 'SIX_HOURS', label: '6h' },
  { key: 'TWELVE_HOURS', label: '12h' },
  { key: 'ONE_DAY', label: '24h' },
] as const
export type Interval = (typeof intervals)[number]
export const DEFAULT_INTERVAL: Interval = intervals[4]

export type DiscoverTab = 'top' | 'trending'

/** The design's toolbar controls: 32px bordered pills on the card surface. */
const tabTrigger = '!px-3 !pb-2 !pt-0 !text-sm'

const controlShell =
  'h-8 rounded-2xl border-2 border-accent bg-secondary black:bg-secondary'

export const QUICK_BUY_PRESETS = ['P1', 'P2', 'P3'] as const

/** Three saved amounts (P1–P3) in one pay token; the active one is in use. */
export interface QuickBuySettings {
  amounts: readonly [string, string, string]
  active: 0 | 1 | 2
  currency: EvmCurrency
}

export function quickBuyAmount(settings: QuickBuySettings): string {
  return settings.amounts[settings.active]
}

/** Ranking tabs, the ranking window and the quick-buy settings, as in the design. */
export function DiscoverToolbar({
  root,
  chainId,
  tab = 'top',
  onTabChange,
  interval,
  onIntervalChange,
  quickBuy,
  onQuickBuyChange,
  disabled,
}: {
  root?: string
  chainId?: TerminalChainId
  tab?: DiscoverTab
  onTabChange?: (tab: DiscoverTab) => void
  interval: Interval
  onIntervalChange?: (interval: Interval) => void
  quickBuy?: QuickBuySettings
  onQuickBuyChange?: (settings: QuickBuySettings) => void
  disabled?: boolean
}) {
  return (
    <div className="flex flex-col gap-3">
      {/* The header carries search on desktop; small screens get it here. */}
      <TerminalSearch root={root} className="lg:hidden" />
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
        <h1 className="sr-only">Discover</h1>
        <Tabs
          value={tab}
          onValueChange={(value) => {
            if (value === 'top' || value === 'trending') onTabChange?.(value)
          }}
        >
          <TabsList
            variant="underline"
            className={classNames(terminalTabList, '!gap-1')}
          >
            <TabsTrigger
              value="top"
              variant="underline"
              className={classNames(terminalTabTrigger, tabTrigger)}
            >
              Top
            </TabsTrigger>
            <TabsTrigger
              value="trending"
              variant="underline"
              disabled={disabled}
              className={classNames(terminalTabTrigger, tabTrigger)}
            >
              Trending
            </TabsTrigger>
            <TabsTrigger
              value="radar"
              variant="underline"
              disabled
              title="Coming soon"
              className={tabTrigger}
            >
              Radar
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex items-center gap-1.5">
          <ToggleGroup
            aria-label="Ranking window"
            animated={false}
            className={classNames(controlShell, '!gap-px !p-[3px]')}
          >
            {intervals.map((option) => (
              <Toggle
                key={option.key}
                disabled={disabled}
                pressed={option === interval}
                onPressedChange={() => onIntervalChange?.(option)}
                className="!h-[22px] !rounded-xl !border-0 !px-2.5 !text-xs !font-normal data-[state=on]:!font-semibold"
              >
                {option.label}
              </Toggle>
            ))}
          </ToggleGroup>
          <div
            className={classNames(
              controlShell,
              'flex items-center overflow-hidden text-xs',
            )}
          >
            <div className="flex items-center gap-1.5 px-2.5">
              <label
                htmlFor="terminal-quick-buy"
                className="whitespace-nowrap text-muted-foreground"
              >
                Quick Buy
              </label>
              <TextField
                id="terminal-quick-buy"
                type="number"
                variant="naked"
                size="sm"
                disabled={disabled || !quickBuy}
                placeholder="0"
                wrapperClassName="!w-10"
                className="!h-5 !min-h-0 !p-0 !text-xs"
                value={quickBuy ? quickBuyAmount(quickBuy) : ''}
                onValueChange={(amount) => {
                  if (!quickBuy) return
                  const amounts = [...quickBuy.amounts] as [
                    string,
                    string,
                    string,
                  ]
                  amounts[quickBuy.active] = amount
                  onQuickBuyChange?.({ ...quickBuy, amounts })
                }}
              />
              {quickBuy && chainId && !disabled ? (
                <TokenSelector
                  chainId={chainId}
                  selected={quickBuy.currency}
                  onSelect={(currency) =>
                    onQuickBuyChange?.({ ...quickBuy, currency })
                  }
                >
                  <button
                    type="button"
                    aria-label={`Pay with ${quickBuy.currency.symbol}`}
                    className="flex items-center gap-1 text-muted-foreground hover:text-primary"
                  >
                    <Currency.Icon
                      currency={quickBuy.currency}
                      width={14}
                      height={14}
                    />
                    <ChevronDownIcon className="size-3" />
                  </button>
                </TokenSelector>
              ) : (
                <span className="flex items-center gap-1">
                  <span className="size-[14px] rounded-full bg-muted" />
                  <ChevronDownIcon className="size-3" />
                </span>
              )}
            </div>
            <span aria-hidden="true" className="h-5 w-px bg-accent" />
            <div
              role="group"
              aria-label="Quick buy preset"
              className="flex h-full"
            >
              {QUICK_BUY_PRESETS.map((label, index) => (
                <button
                  key={label}
                  type="button"
                  disabled={disabled || !quickBuy}
                  aria-pressed={quickBuy?.active === index}
                  onClick={() =>
                    quickBuy &&
                    onQuickBuyChange?.({
                      ...quickBuy,
                      active: index as QuickBuySettings['active'],
                    })
                  }
                  className={classNames(
                    'h-full px-2.5 font-medium text-primary transition-colors hover:bg-muted',
                    (quickBuy?.active ?? 0) === index && 'bg-accent',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
