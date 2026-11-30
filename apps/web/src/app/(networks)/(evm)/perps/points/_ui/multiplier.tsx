import type { PerpsPointsSeason } from '@sushiswap/graph-client/data-api'
import { Progress, SkeletonBox, SkeletonText } from '@sushiswap/ui'
import { useEffect, useMemo, useRef } from 'react'
import { usePointsData } from 'src/lib/perps'
import { useAccount } from 'src/lib/wallet'
import { formatUSD } from 'sushi'
import { PerpsCard } from '~evm/perps/_ui/_common'

export const Multiplier = ({ season }: { season: PerpsPointsSeason }) => {
  const scrollRef = useRef<HTMLDivElement>(null)
  const activeRef = useRef<HTMLDivElement>(null)

  const address = useAccount('evm')
  const { data, isLoading } = usePointsData({
    address,
    season,
  })

  const milestones = data?.pointMultipliers?.slice(1)
  const activeIdx =
    milestones?.findIndex((m) => m.multiplier === data?.currentMultiplier) || 0

  // biome-ignore lint/correctness/useExhaustiveDependencies: rerun on activeIdx change
  useEffect(() => {
    const container = scrollRef.current
    const activeCard = activeRef.current
    if (!container || !activeCard) return

    const containerRect = container.getBoundingClientRect()
    const cardRect = activeCard.getBoundingClientRect()
    const offset =
      cardRect.left -
      containerRect.left +
      cardRect.width / 2 -
      containerRect.width / 2

    container.scrollBy({ left: offset, behavior: 'smooth' })
  }, [activeIdx])

  return (
    <PerpsCard className="p-3 gap-2 flex flex-col justify-between w-full h-full">
      <div className="flex flex-col gap-2">
        <div className="text-perps-muted-50 text-xs lg:text-sm">
          Points Multiplier
        </div>
        {isLoading ? (
          <div className="w-24 h-8">
            <SkeletonText fontSize="xl" />
          </div>
        ) : (
          <div className="bg-gradient-to-r w-fit from-[#27B0E6] from-2% via-[#7D8ACA] via-5% to-[#FA52A0] to-100% text-transparent bg-clip-text text-7xl">
            {data?.currentMultiplier}x
          </div>
        )}
      </div>
      <div className="flex gap-1 max-w-[90vw]">
        {isLoading ? (
          <div className="w-full h-[20px]">
            <SkeletonBox className="w-full h-full" />
          </div>
        ) : (
          <div
            ref={scrollRef}
            className="flex items-start gap-1 overflow-x-auto overflow-y-visible w-full hide-scrollbar"
          >
            {milestones?.map((i, idx) => {
              return (
                <div
                  ref={activeIdx === idx ? activeRef : undefined}
                  key={i.multiplier}
                  className="flex flex-col h-full gap-2 transition-all duration-300 w-full"
                  style={{
                    opacity: activeIdx + 1 >= idx ? 1 : 0.5,
                  }}
                >
                  <ProgressBar
                    start={
                      i.multiplier === 1
                        ? 0
                        : data?.pointMultipliers?.[
                            data.pointMultipliers.indexOf(i) ===
                            data.pointMultipliers.length - 1
                              ? idx - 1
                              : idx
                          ]?.thresholdUsd || 0
                    }
                    end={i.thresholdUsd}
                    current={
                      (data?.totalVolumeUsd || 0) > i.thresholdUsd
                        ? i.thresholdUsd
                        : data?.totalVolumeUsd || 0
                    }
                  />
                  <div className="px-2 py-1 rounded-lg gap-1 flex items-center justify-center h-full text-xs text-perps-muted bg-[#EDF0F314]">
                    {formatUSD(i.thresholdUsd)?.replace('.00', '')}
                    {i.multiplier === data?.nextMultiplier ? (
                      <div className="bg-[#EDF0F314] rounded-lg p-1">
                        <span className="bg-gradient-to-r from-[#27B0E6] from-4% via-[#7D8ACA] via-5% to-[#FA52A0] to-100% text-transparent bg-clip-text">
                          {i.multiplier}x
                        </span>
                      </div>
                    ) : null}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </PerpsCard>
  )
}
const ProgressBar = ({
  start,
  end,
  current,
}: {
  start: number
  end: number
  current: number
}) => {
  const progress = useMemo(() => {
    if (current <= start) return 0
    if (current >= end) return 100
    return ((current - start) / (end - start)) * 100
  }, [start, end, current])

  return (
    <Progress value={progress} className="w-full h-[4px] text-perps-blue" />
  )
}
