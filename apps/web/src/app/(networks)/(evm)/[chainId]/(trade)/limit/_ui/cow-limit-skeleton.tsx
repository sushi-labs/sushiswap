import { Container, SkeletonBox } from '@sushiswap/ui'
import { CurrencyInputSkeleton } from 'src/lib/wagmi/components/web3-input/currency/currency-input-skeleton'
import { SwapInputLabel } from '../../_ui/swap-input-label'
import { SwitchTokensButton } from '../../_ui/switch-tokens-button'
import { SimpleSwapWidgetFrame } from '../../swap/_ui/simple-swap-widget-frame'

export function CowLimitSkeleton(): React.JSX.Element {
  return (
    <Container maxWidth="xl" className="relative">
      <SimpleSwapWidgetFrame mode="limit" loading>
        <CurrencyInputSkeleton
          label={<SwapInputLabel type="INPUT" chainId={1} />}
          className="border border-field p-4 bg-field rounded-2xl"
        />
        <SwitchTokensButton disabled />
        <CurrencyInputSkeleton
          label={<SwapInputLabel type="OUTPUT" chainId={1} />}
          className="border border-field p-4 bg-field rounded-2xl"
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
