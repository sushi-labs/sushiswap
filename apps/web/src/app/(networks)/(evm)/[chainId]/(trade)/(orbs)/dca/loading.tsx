import { Container, SkeletonBox } from '@sushiswap/ui'
import { SwapWidgetCard } from '../../_ui/swap-widget-card'
import { OrbsBanner } from '../_ui/orbs-banner'

export default function SwapDCALoading() {
  return (
    <Container maxWidth="xl">
      <SwapWidgetCard loading>
        <SkeletonBox className="my-2 h-10 w-full rounded-xl" />
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-[10px]">
            <SkeletonBox className="w-full h-[142px] rounded-xl" />
            <SkeletonBox className="w-full h-[102px] rounded-xl" />
          </div>
          <div className="flex flex-wrap gap-3 py-6 mb-1">
            <SkeletonBox className="flex-1 w-full h-[54px] rounded-xl" />
            <SkeletonBox className="flex-1 w-full h-[54px] rounded-xl" />
          </div>
          <SkeletonBox className="w-full h-[52px] rounded-xl" />
        </div>
        <SkeletonBox className="w-full h-[52px] rounded-xl" />
        <OrbsBanner />
      </SwapWidgetCard>
    </Container>
  )
}
