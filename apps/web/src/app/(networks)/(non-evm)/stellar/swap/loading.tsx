import { Container } from '@sushiswap/ui'
import type { ReactElement } from 'react'
import { StellarChainId } from 'sushi/stellar'
import { SimpleSwapWidgetSkeleton } from '~evm/[chainId]/(trade)/swap/_ui/simple-swap-widget-skeleton'

export default function StellarSwapLoading(): ReactElement {
  return (
    <Container maxWidth={null} className="swap-widget max-w-[32.5rem]">
      <SimpleSwapWidgetSkeleton chainId={StellarChainId.STELLAR} />
    </Container>
  )
}
