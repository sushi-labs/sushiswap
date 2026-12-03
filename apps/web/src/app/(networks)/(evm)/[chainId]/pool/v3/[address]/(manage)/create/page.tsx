import { notFound } from 'next/navigation'
import { type ReactElement, Suspense } from 'react'
import { isEvmAddress, isSushiSwapV3ChainId } from 'sushi/evm'
import { ConcentratedLiquidityProvider } from '~evm/[chainId]/_ui/concentrated-liquidity-provider'
import Loading from '../../loading'
import { NewPosition } from './_ui/new-position'

interface PageProps {
  params: Promise<{ address: string; chainId: string }>
}

export default function PositionsCreatePage(props: PageProps): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <PositionsCreatePageContent {...props} />
    </Suspense>
  )
}

async function PositionsCreatePageContent(
  props: PageProps,
): Promise<ReactElement> {
  const params = await props.params
  const { chainId: _chainId, address } = params
  const chainId = +_chainId
  if (!isSushiSwapV3ChainId(chainId) || !isEvmAddress(address)) {
    return notFound()
  }

  return (
    <ConcentratedLiquidityProvider>
      <NewPosition address={address} chainId={chainId} />
    </ConcentratedLiquidityProvider>
  )
}
