import { notFound } from 'next/navigation'
import { type ReactElement, Suspense } from 'react'
import { parsePositionTokenId } from 'src/lib/wagmi/hooks/positions/position-token-id'
import { isEvmAddress, isSushiSwapV3ChainId } from 'sushi/evm'
import Loading from '../../loading'
import { V3PositionView } from './_common/ui/v3-position-view'

interface PageProps {
  params: Promise<{ chainId: string; address: string; position: string }>
}

export default function V3PositionsPage(props: PageProps): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <V3PositionsPageContent {...props} />
    </Suspense>
  )
}

async function V3PositionsPageContent(props: PageProps): Promise<ReactElement> {
  const params = await props.params

  const { chainId: _chainId, address, position } = params
  const chainId = +_chainId

  if (!isSushiSwapV3ChainId(chainId)) {
    return notFound()
  }

  if (!isEvmAddress(address)) {
    return notFound()
  }

  if (!parsePositionTokenId(position)) {
    return notFound()
  }

  return (
    <V3PositionView chainId={chainId} address={address} position={position} />
  )
}
