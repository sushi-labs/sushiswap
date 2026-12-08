import { isSushiSwapChainId } from '@sushiswap/graph-client/data-api'
import { Container } from '@sushiswap/ui'
import { notFound } from 'next/navigation'
import { NavigationItems } from '../navigation-items'
import { TableFiltersSearchToken } from './_ui/table-filters-search-token'
import { TokensTable } from './_ui/tokens-table'

export default async function TokensPage(props: {
  params: Promise<{ chainId: string }>
}) {
  const params = await props.params
  const chainId = +params.chainId

  if (!isSushiSwapChainId(chainId)) {
    return notFound()
  }

  return (
    <Container maxWidth="7xl" className="px-4 mb-8">
      <div className="flex flex-wrap justify-between items-center gap-3 md:mb-4">
        <NavigationItems chainId={chainId} />
        <TableFiltersSearchToken />
      </div>
      <TokensTable chainId={chainId} />
    </Container>
  )
}
