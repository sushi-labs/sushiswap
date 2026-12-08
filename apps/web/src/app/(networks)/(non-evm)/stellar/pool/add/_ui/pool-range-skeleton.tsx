import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  SkeletonBox,
  SkeletonCircle,
  SkeletonText,
} from '@sushiswap/ui'
import type { ReactElement } from 'react'

export function PoolRangeSkeleton({
  showChart,
  priceUnit,
}: {
  showChart: boolean
  priceUnit: string
}): ReactElement {
  return (
    <>
      <span role="status" className="sr-only">
        Checking pool…
      </span>
      <div aria-hidden="true" className="flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          <SkeletonText fontSize="sm" className="max-w-48" />
          {showChart && <SkeletonBox className="h-56 w-full" />}
        </div>
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {['w-24', 'w-12', 'w-14', 'w-16'].map((width) => (
              <SkeletonBox
                key={width}
                className={`h-8 !rounded-full ${width}`}
              />
            ))}
            {showChart && (
              <>
                <SkeletonBox className="h-8 w-32 !rounded-full" />
                <SkeletonBox className="h-8 w-36 !rounded-full" />
              </>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {['Min Price', 'Max Price'].map((label) => (
              <Card
                key={label}
                variant="outline"
                className="!bg-muted shadow-none w-full"
              >
                <CardHeader>
                  <CardTitle>{label}</CardTitle>
                  <CardDescription>{priceUnit}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex h-12 items-center gap-2">
                    <div className="min-w-0 flex-1">
                      <SkeletonText fontSize="2xl" className="max-w-36" />
                    </div>
                    <SkeletonCircle radius={32} />
                    <SkeletonCircle radius={32} />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Prices are adjusted to the nearest supported price increment.
          </p>
        </div>
      </div>
    </>
  )
}
