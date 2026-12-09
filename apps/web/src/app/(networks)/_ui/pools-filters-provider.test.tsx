import { renderToStaticMarkup } from 'react-dom/server'
import { getPoolProtocols } from 'src/lib/pool/pool-protocols'
import { EvmChainId } from 'sushi/evm'
import { describe, expect, it, vi } from 'vitest'
import {
  PoolsFiltersProvider,
  useAvailablePoolProtocols,
  usePoolFilters,
} from './pools-filters-provider'

const navigation = vi.hoisted(() => ({ search: '' }))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(navigation.search),
}))

function FilterValues(): React.ReactNode {
  const available = useAvailablePoolProtocols()
  const { protocols } = usePoolFilters()

  return (
    <output data-available={available.join(',')}>{protocols.join(',')}</output>
  )
}

describe('PoolsFiltersProvider protocol filters', () => {
  const v4 = 'SUSHISWAP_V4'
  const legacyProtocols = 'SUSHISWAP_V3,SUSHISWAP_V2'
  const allProtocols = `${v4},${legacyProtocols}`

  it.each([
    {
      chainId: EvmChainId.ROBINHOOD,
      search: '',
      available: allProtocols,
      selected: allProtocols,
    },
    {
      chainId: EvmChainId.ROBINHOOD,
      search: v4,
      available: allProtocols,
      selected: v4,
    },
    {
      chainId: EvmChainId.ETHEREUM,
      search: v4,
      available: legacyProtocols,
      selected: legacyProtocols,
    },
    {
      chainId: EvmChainId.ROBINHOOD,
      search: `${v4},${v4},invalid`,
      available: allProtocols,
      selected: v4,
    },
  ])(
    'resolves protocol selection $search on chain $chainId',
    ({ chainId, search, available, selected }) => {
      navigation.search = `protocols=${search}`
      const markup = renderToStaticMarkup(
        <PoolsFiltersProvider availableProtocols={getPoolProtocols(chainId)}>
          <FilterValues />
        </PoolsFiltersProvider>,
      )

      expect(markup).toBe(
        `<output data-available="${available}">${selected}</output>`,
      )
    },
  )
})
