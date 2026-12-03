import { Container } from '@sushiswap/ui'
import type { ReactElement } from 'react'
import { StellarChainId } from 'sushi/stellar'
import { SimpleSwapWidgetSkeleton } from '~evm/[chainId]/(trade)/swap/_ui/simple-swap-widget-skeleton'

export default function StellarSwapLoading(): ReactElement {
  return (
    <Container maxWidth="xl">
      <SimpleSwapWidgetSkeleton chainId={StellarChainId.STELLAR} />
    </Container>
  )
}
