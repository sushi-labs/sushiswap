import { Container, SkeletonBox } from '@sushiswap/ui'
import { SwapWidgetCard } from '../../_ui/swap-widget-card'

export default function LegacyLimitLoading(): React.JSX.Element {
  return (
    <Container maxWidth="xl">
      <SwapWidgetCard loading>
        <SkeletonBox className="my-2 h-10 w-full rounded-xl" />
        <SkeletonBox className="h-7 w-36 rounded-lg" />
        <SkeletonBox className="h-10 w-full rounded-lg" />
        <SkeletonBox className="h-[52px] w-full rounded-xl" />
      </SwapWidgetCard>
    </Container>
  )
}
