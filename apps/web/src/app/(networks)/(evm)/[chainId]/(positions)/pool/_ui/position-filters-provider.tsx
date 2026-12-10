'use client'
import {
  isSushiSwapV4ChainId,
  type PoolChainId,
} from '@sushiswap/graph-client/data-api'
import { useIsMounted, useLocalStorage } from '@sushiswap/hooks'
import { useSearchParams } from 'next/navigation'
import {
  createContext,
  type FC,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { PROTOCOL_MAP } from 'src/lib/constants'
import {
  isSushiSwapV2ChainId,
  isSushiSwapV3ChainId,
  SushiSwapProtocol,
} from 'sushi/evm'

const POSITION_PROTOCOLS = [
  {
    value: 'v4',
    protocol: SushiSwapProtocol.SUSHISWAP_V4,
    supportsChain: isSushiSwapV4ChainId,
  },
  {
    value: 'v3',
    protocol: SushiSwapProtocol.SUSHISWAP_V3,
    supportsChain: isSushiSwapV3ChainId,
  },
  {
    value: 'v2',
    protocol: SushiSwapProtocol.SUSHISWAP_V2,
    supportsChain: isSushiSwapV2ChainId,
  },
] as const

export type PositionTabType =
  | 'all'
  | (typeof POSITION_PROTOCOLS)[number]['value']

interface PositionTabOption {
  value: PositionTabType
  label: string
}

function getTabOptions(chainId: PoolChainId): PositionTabOption[] {
  const options = POSITION_PROTOCOLS.filter(({ supportsChain }) =>
    supportsChain(chainId),
  ).map(({ value, protocol }) => ({ value, label: PROTOCOL_MAP[protocol] }))

  return options.length ? [{ value: 'all', label: 'All' }, ...options] : options
}

interface State {
  state: {
    tab: PositionTabType
    hideClosedPositions: boolean
    tabOptions: PositionTabOption[]
  }
  mutate: {
    setTab: (tab: PositionTabType) => void
    setHideClosedPositions: (hide: boolean) => void
  }
}

const PositionFiltersContext = createContext<
  (State & { defaultTab: PositionTabType }) | undefined
>(undefined)

interface PositionFiltersProviderProps {
  children: React.ReactNode
  chainId: PoolChainId
}

const PositionFiltersProvider: FC<PositionFiltersProviderProps> = ({
  children,
  chainId,
}) => {
  const tabOptions = useMemo(() => getTabOptions(chainId), [chainId])
  const searchParams = useSearchParams()
  const urlTabOption = tabOptions.find(
    (item) => item.value === searchParams.get('tab'),
  )

  const defaultTab =
    urlTabOption?.value ??
    tabOptions.find(({ value }) => value !== 'all')?.value ??
    'v3'
  const [savedTab, setTab] = useLocalStorage<PositionTabType>('tab', defaultTab)
  const tab =
    tabOptions.find((item) => item.value === savedTab)?.value ?? defaultTab

  // An explicit URL selection takes precedence over the saved preference.
  // Synchronize URL/network changes so the dropdown remains free to change tabs.
  useEffect(() => {
    if (urlTabOption) setTab(urlTabOption.value)
  }, [urlTabOption, setTab])

  const [hideClosedPositions, setHideClosedPositions] = useState(true)
  return (
    <PositionFiltersContext.Provider
      value={useMemo(() => {
        return {
          defaultTab,
          state: {
            tab,
            hideClosedPositions,
            tabOptions,
          },
          mutate: {
            setTab,
            setHideClosedPositions,
          },
        }
      }, [defaultTab, tab, hideClosedPositions, tabOptions, setTab])}
    >
      {children}
    </PositionFiltersContext.Provider>
  )
}

function usePositionFilters(): State {
  const context = useContext(PositionFiltersContext)
  // Suspense can delay a consumer's hydration beyond the provider's mount.
  const isMounted = useIsMounted()

  return useMemo(() => {
    if (!context) {
      throw new Error('Hook can only be used inside Position Filters Context')
    }

    return {
      state: {
        ...context.state,
        tab: isMounted ? context.state.tab : context.defaultTab,
      },
      mutate: context.mutate,
    }
  }, [context, isMounted])
}

export { PositionFiltersProvider, usePositionFilters }
