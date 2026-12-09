import { Container, SkeletonBox } from '@sushiswap/ui'
import { SwitchArrowsIcon } from '@sushiswap/ui/icons/switch-arrows-icon'
import { CurrencyInputSkeleton } from 'src/lib/wagmi/components/web3-input/currency/currency-input-skeleton'
import { SimpleSwapWidgetFrame } from '../../swap/_ui/simple-swap-widget-frame'

export function CowLimitSkeleton(): React.JSX.Element {
  return (
    <Container maxWidth="xl" className="relative">
      <SimpleSwapWidgetFrame mode="limit" loading>
        <CurrencyInputSkeleton
          label="Sell"
          className="border border-accent p-4 bg-muted rounded-2xl"
        />
        <div className="mt-[-28px] mb-[-28px] flex justify-center">
          <div className="shadow-md z-10 bg-background dark:bg-muted py-3 px-7 border border-accent rounded-full">
            <SwitchArrowsIcon className="size-3.5" />
          </div>
        </div>
        <CurrencyInputSkeleton
          label="Minimum receive"
          className="border border-accent p-4 bg-muted rounded-2xl"
        />
        <SkeletonBox className="h-36 w-full !rounded-2xl" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-muted-foreground">
            Expires in
          </span>
          <SkeletonBox className="h-9 w-64 max-w-full !rounded-full" />
        </div>
        <SkeletonBox className="h-[52px] w-full !rounded-full" />
        <SkeletonBox className="h-[52px] w-full !rounded-full" />
      </SimpleSwapWidgetFrame>
    </Container>
  )
}
