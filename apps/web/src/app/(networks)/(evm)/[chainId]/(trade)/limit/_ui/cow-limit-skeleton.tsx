import { Container, SkeletonBox } from '@sushiswap/ui'
import { CurrencyInputSkeleton } from 'src/lib/wagmi/components/web3-input/currency/currency-input-skeleton'
import { SwapInputLabel } from '../../_ui/swap-input-label'
import { SwitchTokensButton } from '../../_ui/switch-tokens-button'
import { SimpleSwapWidgetFrame } from '../../swap/_ui/simple-swap-widget-frame'

export function CowLimitSkeleton(): React.JSX.Element {
  return (
    <Container maxWidth="xl" className="relative">
      <SimpleSwapWidgetFrame mode="limit" loading>
        <SkeletonBox className="h-32 w-full !rounded-2xl" />
        <CurrencyInputSkeleton
          label={<SwapInputLabel type="SELL" chainId={1} />}
          className="rounded-2xl border border-field bg-muted p-4 sm:px-5"
        />
        <SwitchTokensButton disabled />
        <CurrencyInputSkeleton
          label={<SwapInputLabel type="BUY" chainId={1} />}
          className="rounded-2xl border border-field bg-muted p-4 sm:px-5"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 sm:px-2">
          <span className="text-sm text-muted-foreground">Expiry</span>
          <SkeletonBox className="h-7 w-64 max-w-full !rounded-full" />
        </div>
        <SkeletonBox className="h-[52px] w-full !rounded-2xl" />
        <SkeletonBox className="h-[52px] w-full !rounded-full" />
      </SimpleSwapWidgetFrame>
    </Container>
  )
}
