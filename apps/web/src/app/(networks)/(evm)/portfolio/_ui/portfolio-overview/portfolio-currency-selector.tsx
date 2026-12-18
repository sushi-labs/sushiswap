import { CheckIcon, ChevronDownIcon } from '@heroicons/react/20/solid'
import type { GetPortfolioWallet } from '@sushiswap/graph-client/data-api'
import {
  Button,
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@sushiswap/ui'
import type { ReactElement } from 'react'
import { useFiatCurrency } from 'src/lib/fiat-currency/fiat-currency-context'
import { useFiatRates } from 'src/lib/fiat-currency/use-fiat-rates'
import { usePortfolioCurrencySelector } from './use-portfolio-currency-selector'

export function PortfolioCurrencySelector({
  address,
  isRestoring,
}: {
  address: GetPortfolioWallet[keyof GetPortfolioWallet]
  isRestoring: boolean
}): ReactElement {
  const { currency, selectedCurrency, rate, ready } = useFiatCurrency()
  const { open, onOpenChange, onSelect } = usePortfolioCurrencySelector(
    address,
    isRestoring,
  )
  const { rates, isFetching, refetch } = useFiatRates(
    open && selectedCurrency === 'USD',
  )
  const currencies = [{ quote: 'USD', name: 'US Dollar' }, ...rates]
  const fallback = ready && currency !== selectedCurrency

  return (
    <>
      <Popover modal open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="xs"
            aria-label={`Display currency, ${currency}`}
            icon={ChevronDownIcon}
            iconPosition="end"
            iconProps={{ className: 'text-muted-foreground' }}
          >
            {currency}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          aria-label="Display currency"
          className="flex flex-col overflow-hidden !p-0"
        >
          <Command
            label="Display currency"
            defaultValue={currency}
            className="min-h-0"
          >
            <CommandInput
              placeholder="Search currency"
              aria-label="Search currency"
            />
            <CommandList className="scroll border-t border-accent p-1">
              <CommandEmpty>No currency found.</CommandEmpty>
              {currencies.map(({ quote: code, name = '' }) => (
                <CommandItem
                  key={code}
                  value={code}
                  keywords={[name]}
                  aria-current={code === selectedCurrency}
                  className="cursor-pointer gap-2 aria-selected:bg-muted"
                  onSelect={onSelect}
                >
                  <span className="w-10 shrink-0 font-medium">{code}</span>
                  <span className="truncate text-muted-foreground">{name}</span>
                  {code === selectedCurrency && (
                    <CheckIcon
                      aria-label="Selected"
                      className="ml-auto size-4 shrink-0 text-pink"
                    />
                  )}
                </CommandItem>
              ))}
            </CommandList>
          </Command>
          <div className="shrink-0 border-t border-accent px-3 py-2 text-xs text-muted-foreground">
            {fallback || !rates.length ? (
              <div
                role="status"
                className="flex items-center justify-between gap-2"
              >
                {isFetching ? (
                  'Loading exchange rates…'
                ) : (
                  <>
                    {fallback
                      ? `${selectedCurrency} rate unavailable.`
                      : 'Exchange rates unavailable.'}
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={() => void refetch()}
                    >
                      Retry
                    </Button>
                  </>
                )}
              </div>
            ) : (
              <>
                {rate && (
                  <p className="mb-1">
                    1 USD ≈ {rate.rate} {currency} · {rate.date}
                  </p>
                )}
                All values, including history, use the latest available
                reference rate.
              </>
            )}
          </div>
        </PopoverContent>
      </Popover>
      {fallback && (
        <span role="status" className="text-xs text-muted-foreground">
          {selectedCurrency} rate unavailable. Showing USD.
        </span>
      )}
    </>
  )
}
