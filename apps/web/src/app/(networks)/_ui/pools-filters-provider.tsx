'use client'

import { useRouter } from 'next/navigation'
import {
  createContext,
  type FC,
  type ReactNode,
  type SetStateAction,
  useContext,
  useMemo,
  useState,
} from 'react'
import { parseArgs } from 'src/lib/functions'
import { useTypedSearchParams } from 'src/lib/hooks/use-typed-search-params'
import { getPoolProtocols, POOL_PROTOCOLS } from 'src/lib/pool/pool-protocols'
import * as z from 'zod'

const DEFAULT_PROTOCOLS = getPoolProtocols()

export type PoolFilterProtocol = (typeof POOL_PROTOCOLS)[number]

export const poolFiltersSchema = z.object({
  tokenSymbols: z.coerce.string().transform((symbols) => {
    return symbols.split(',').filter((symbol) => symbol !== '')
  }),
  protocols: z.string().transform((protocols) => {
    const selected = new Set(protocols.split(','))
    return POOL_PROTOCOLS.filter((protocol) => selected.has(protocol))
  }),
  farmsOnly: z
    .string()
    .transform((bool) => (bool ? bool === 'true' : undefined)),
  smartPoolsOnly: z
    .string()
    .transform((bool) => (bool ? bool === 'true' : undefined)),
})

export type PoolFilters = z.infer<typeof poolFiltersSchema>

type SetFilters = {
  (next: SetStateAction<PoolFilters>): void
  (reset?: undefined): void
}

type PoolsFiltersContext = {
  availableProtocols: readonly PoolFilterProtocol[]
  state: PoolFilters
  mutate: {
    setFilters: SetFilters
  }
}

const FilterContext = createContext<PoolsFiltersContext | undefined>(undefined)

interface PoolsFiltersProviderProps {
  children?: ReactNode
  availableProtocols: readonly PoolFilterProtocol[]
}

function usePoolsFiltersContext(): PoolsFiltersContext {
  const context = useContext(FilterContext)
  if (!context) {
    throw new Error('Hook can only be used inside Filter Context')
  }

  return context
}

export function usePoolFilters(): PoolFilters {
  return usePoolsFiltersContext().state
}

export function useAvailablePoolProtocols(): readonly PoolFilterProtocol[] {
  return usePoolsFiltersContext().availableProtocols
}

export function useSetPoolFilters(): SetFilters {
  return usePoolsFiltersContext().mutate.setFilters
}

const DEFAULT_STATE: PoolFilters = {
  tokenSymbols: [],
  protocols: [],
  farmsOnly: false,
  smartPoolsOnly: false,
}

function getSelectedProtocols(
  protocols: PoolFilterProtocol[] | undefined,
  availableProtocols: readonly PoolFilterProtocol[],
): PoolFilterProtocol[] {
  const selected = availableProtocols.filter((protocol) =>
    protocols?.includes(protocol),
  )
  return selected.length ? selected : [...availableProtocols]
}

const PoolsFiltersUrlProvider: FC<PoolsFiltersProviderProps> = ({
  children,
  availableProtocols,
}) => {
  const { replace } = useRouter()

  const urlFilters = useTypedSearchParams(poolFiltersSchema.partial())

  const state = useMemo<PoolFilters>(() => {
    const { tokenSymbols, protocols, farmsOnly, smartPoolsOnly } = urlFilters
    return {
      tokenSymbols: tokenSymbols ?? DEFAULT_STATE.tokenSymbols,
      protocols: getSelectedProtocols(protocols, availableProtocols),
      farmsOnly: farmsOnly ?? DEFAULT_STATE.farmsOnly,
      smartPoolsOnly: smartPoolsOnly ?? DEFAULT_STATE.smartPoolsOnly,
    }
  }, [availableProtocols, urlFilters])

  const mutate = useMemo(() => {
    const setFilters: SetFilters = (filters) => {
      if (typeof filters === 'function') {
        void replace(parseArgs(filters(state)))
      } else {
        void replace(parseArgs(filters ?? {}))
      }
    }

    return {
      setFilters,
    }
  }, [replace, state])

  return (
    <FilterContext.Provider
      value={useMemo(
        () => ({ state, mutate, availableProtocols }),
        [state, mutate, availableProtocols],
      )}
    >
      {children}
    </FilterContext.Provider>
  )
}

const PoolsFiltersLocalStateProvider: FC<PoolsFiltersProviderProps> = ({
  children,
  availableProtocols,
}) => {
  const [state, setState] = useState<PoolFilters>(DEFAULT_STATE)
  const resolvedState = useMemo(
    () => ({
      ...state,
      protocols: getSelectedProtocols(state.protocols, availableProtocols),
    }),
    [state, availableProtocols],
  )

  const mutate = useMemo(() => {
    const setFilters: SetFilters = (filters) => {
      if (typeof filters === 'function') {
        setState(filters(resolvedState))
      } else {
        setState(filters ?? DEFAULT_STATE)
      }
    }

    return {
      setFilters,
    }
  }, [resolvedState])

  return (
    <FilterContext.Provider
      value={useMemo(
        () => ({ state: resolvedState, mutate, availableProtocols }),
        [resolvedState, mutate, availableProtocols],
      )}
    >
      {children}
    </FilterContext.Provider>
  )
}

export function PoolsFiltersProvider({
  url = true,
  availableProtocols = DEFAULT_PROTOCOLS,
  children,
}: Partial<PoolsFiltersProviderProps> & { url?: boolean }): ReactNode {
  const Provider = url
    ? PoolsFiltersUrlProvider
    : PoolsFiltersLocalStateProvider

  return <Provider availableProtocols={availableProtocols}>{children}</Provider>
}
