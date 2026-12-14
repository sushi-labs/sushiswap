import { Container, SkeletonBox } from '@sushiswap/ui'
import { SwapWidgetCard } from '../../_ui/swap-widget-card'
import { OrbsBanner } from '../_ui/orbs-banner'

export default function SwapTakeProfitLoading() {
  return (
    <Container maxWidth="xl">
      <SwapWidgetCard loading>
        <SkeletonBox className="my-2 h-10 w-full rounded-xl" />
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-2">
            <SkeletonBox className="w-full h-[157px] rounded-xl" />
            <div className="flex flex-col gap-[10px]">
              <SkeletonBox className="w-full h-[142px] rounded-xl" />
              <SkeletonBox className="w-full h-[142px] rounded-xl" />
            </div>
          </div>
          <div className="flex justify-end gap-2 py-1">
            <SkeletonBox className="w-[69px] h-[28px] rounded-xl" />
            <SkeletonBox className="w-[80px] h-[28px] rounded-xl" />
            <SkeletonBox className="w-[87px] h-[28px] rounded-xl" />
            <SkeletonBox className="w-[73px] h-[28px] rounded-xl" />
          </div>
        </div>
        <SkeletonBox className="w-full h-[52px] rounded-xl" />
        <SkeletonBox className="w-full h-[52px] rounded-xl" />
        <OrbsBanner />
      </SwapWidgetCard>
    </Container>
  )
}
