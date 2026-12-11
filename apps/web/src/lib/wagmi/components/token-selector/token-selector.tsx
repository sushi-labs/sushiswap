'use client'

import { MagnifyingGlassIcon } from '@heroicons/react/24/solid'
import { useBreakpoint, useDebounce } from '@sushiswap/hooks'
import {
  InterfaceEventName,
  InterfaceModalName,
  Trace,
} from '@sushiswap/telemetry'
import {
  classNames,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  gtagEvent,
  PerpsDialogContent,
  TextField,
} from '@sushiswap/ui'
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import type { WalletAddressFor } from 'src/lib/wallet/types'
import type { TokenSelectorChainId } from './config'
import { CurrencyInfo } from './currency-info'
import { DesktopNetworkSelector } from './desktop-network-selector'
import { MobileNetworkSelector } from './mobile-network-selector'
import { NetworkSelectorBar } from './network-selector-bar'
import type { TokenSelectorSelection } from './selection'
import { TokenSelectorStates } from './token-selector-states'
import {
  type TokenSelectorTheme,
  TokenSelectorThemeProvider,
} from './token-selector-theme'

interface TokenSelectorProps<
  TChainId extends TokenSelectorChainId,
  TNetwork extends TokenSelectorChainId = TChainId,
  TAllowPairSelection extends boolean = false,
> {
  id?: string
  selected: CurrencyFor<TChainId> | undefined
  chainId: TChainId
  account?: WalletAddressFor<TChainId>
  onSelect?(
    selection: TokenSelectorSelection<TChainId, TAllowPairSelection>,
  ): void
  onOpenChange?(open: boolean): void
  allowPairSelection?: TAllowPairSelection
  children: ReactNode
  currencies?: Record<string, CurrencyFor<TChainId, { approved?: boolean }>>
  includeNative?: boolean
  hideSearch?: boolean
  networks?: readonly TNetwork[]
  selectedNetwork?: TNetwork
  onNetworkSelect?: (network: TNetwork) => void
  networkSelectorLayout?: 'sidebar' | 'bar'
  theme?: TokenSelectorTheme
}

export function TokenSelector<
  TChainId extends TokenSelectorChainId,
  TNetwork extends TokenSelectorChainId = TChainId,
  TAllowPairSelection extends boolean = false,
>(props: TokenSelectorProps<TChainId, TNetwork, TAllowPairSelection>) {
  const {
    includeNative = true,
    selected,
    allowPairSelection,
    chainId,
    account,
    children,
    currencies: _currencies,
    hideSearch,
    networks,
    selectedNetwork,
    onNetworkSelect,
    networkSelectorLayout = 'sidebar',
    theme = 'default',
  } = props
  const connectedAddress = useAccount(chainId)
  const address = account ?? connectedAddress

  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [currencyInfo, showCurrencyInfo] = useState<
    CurrencyFor<TChainId> | false
  >(false)

  const debouncedQuery = useDebounce(query, 250)

  useEffect(() => {
    if (debouncedQuery) gtagEvent('token-search', { query: debouncedQuery })
  }, [debouncedQuery])

  // Reset transient selector navigation when the dialog is closed.
  useEffect(() => {
    if (!open) {
      setQuery('')
      showCurrencyInfo(false)
    }
  }, [open])

  const currencies = useMemo(() => {
    if (_currencies) {
      return Object.values(_currencies)
    }
  }, [_currencies])

  const _onOpenChange = useCallback(
    (open: boolean) => {
      setOpen(open)
      props.onOpenChange?.(open)
    },
    [props.onOpenChange],
  )

  const _onSelect = useCallback(
    (selection: TokenSelectorSelection<TChainId, TAllowPairSelection>) => {
      props.onSelect?.(selection)

      _onOpenChange(false)
    },
    [props.onSelect, _onOpenChange],
  )

  const _onNetworkSelect = useCallback(
    (network: TNetwork) => {
      if (networkSelectorLayout === 'bar') setQuery('')
      if (currencyInfo) {
        showCurrencyInfo(false)
      }

      if (onNetworkSelect) {
        onNetworkSelect(network)
      }
    },
    [onNetworkSelect, currencyInfo, networkSelectorLayout],
  )

  const { isMd } = useBreakpoint('md')

  const content = (
    <Trace
      name={InterfaceEventName.TOKEN_SELECTOR_OPENED}
      modal={InterfaceModalName.TOKEN_SELECTOR}
      shouldLogImpression
    >
      {networkSelectorLayout === 'sidebar' &&
      networks &&
      selectedNetwork &&
      onNetworkSelect &&
      isMd ? (
        <DesktopNetworkSelector
          networks={networks}
          selectedNetwork={selectedNetwork}
          onSelect={_onNetworkSelect}
        />
      ) : null}
      <div
        className={classNames(
          'relative flex flex-col gap-2 flex-1 overflow-y-auto p-6',
          theme === 'perps' && 'min-h-0',
        )}
      >
        {currencyInfo ? (
          <CurrencyInfo
            currency={currencyInfo}
            onBack={() => showCurrencyInfo(false)}
          />
        ) : null}
        <DialogHeader className="!text-left">
          <DialogTitle
            className={classNames(theme === 'perps' && '!text-perps-muted')}
          >
            Select a token
          </DialogTitle>
          <DialogDescription
            className={classNames(theme === 'perps' && '!text-perps-muted-50')}
            aria-describedby="token-selector-description"
          />
        </DialogHeader>
        {networkSelectorLayout === 'sidebar' &&
        networks &&
        selectedNetwork &&
        onNetworkSelect &&
        !isMd ? (
          <MobileNetworkSelector
            networks={networks}
            selectedNetwork={selectedNetwork}
            onSelect={_onNetworkSelect}
          />
        ) : null}
        {!hideSearch ? (
          <div className="flex gap-1.5 flex-col mt-1">
            <TextField
              placeholder={'Search tokens or paste address'}
              icon={MagnifyingGlassIcon}
              iconProps={{
                className: classNames(
                  theme === 'perps' && '!text-perps-muted-50',
                ),
              }}
              type="text"
              testdata-id={`token-selector-address-input`}
              value={query}
              onValueChange={setQuery}
              className={classNames(
                '!font-normal',
                theme === 'perps'
                  ? '!border !border-white/[0.06] !bg-white/[0.04] !text-perps-muted placeholder:!text-perps-muted-50 focus:!border-perps-blue'
                  : '!border-[0.5px] !border-accent !bg-secondary text-muted placeholder:text-muted-50 focus:border-accent !rounded-full',
              )}
            />
            <p
              className={classNames(
                'text-xs text-muted-foreground',
                theme === 'perps' && '!text-perps-muted-50',
              )}
            >
              {allowPairSelection
                ? 'Search by name, symbol, token address, or pool address.'
                : 'Search by name, symbol, or token address.'}
            </p>
          </div>
        ) : null}
        {networkSelectorLayout === 'bar' &&
        networks &&
        selectedNetwork &&
        onNetworkSelect ? (
          <NetworkSelectorBar
            networks={networks}
            selectedNetwork={selectedNetwork}
            onSelect={_onNetworkSelect}
          />
        ) : null}
        <div
          id="token-list-container"
          className="flex flex-1 flex-grow flex-col gap-3 space-y-2 overflow-y-scroll scroll py-0.5"
        >
          <TokenSelectorStates
            selected={selected}
            chainId={chainId}
            account={address}
            onSelect={_onSelect}
            allowPairSelection={allowPairSelection}
            currencies={currencies}
            includeNative={includeNative}
            search={query}
            onShowInfo={showCurrencyInfo}
          />
        </div>
      </div>
    </Trace>
  )

  return (
    <TokenSelectorThemeProvider theme={theme}>
      <Dialog open={open} onOpenChange={_onOpenChange}>
        <DialogTrigger asChild>{children}</DialogTrigger>
        {theme === 'perps' ? (
          <PerpsDialogContent
            className={classNames(
              'h-[calc(100dvh-56px)] md:h-[80vh] !w-full !p-0 md:!w-fit',
              networks ? 'md:min-w-[720px]' : 'md:min-w-[600px]',
            )}
            wrapperClassName="!flex h-full min-h-0 !flex-col overflow-hidden md:!flex-row"
          >
            {content}
          </PerpsDialogContent>
        ) : (
          <DialogContent
            className={classNames(
              'h-[calc(100dvh-56px)] md:h-[80vh] !flex !flex-col w-fit !p-0',
              networkSelectorLayout === 'sidebar' && 'md:!flex-row',
              networks && networkSelectorLayout === 'sidebar'
                ? 'md:min-w-[720px]'
                : 'md:min-w-[570px]',
            )}
          >
            {content}
          </DialogContent>
        )}
      </Dialog>
    </TokenSelectorThemeProvider>
  )
}
