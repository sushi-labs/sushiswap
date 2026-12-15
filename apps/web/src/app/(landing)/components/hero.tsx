import { ArrowDown } from 'lucide-react'
import type { ReactElement } from 'react'
import { ChainId } from 'sushi'
import { UnifiedSwap } from '~evm/[chainId]/(trade)/swap/unified-swap'
import { FadeInSection } from './fade-in-section'

export function Hero(): ReactElement {
  return (
    <FadeInSection
      aria-labelledby="home-title"
      className="flex min-h-[calc(100svh-3.5rem)] flex-col items-center gap-5 px-4 pb-6 pt-4 md:pt-8 text-center lg:pt-12 lg:[@media(min-height:960px)]:gap-8 lg:[@media(min-height:960px)]:pb-14 [@media(scripting:none)]:min-h-0"
    >
      <h1
        id="home-title"
        className="max-w-[60rem] text-balance text-4xl leading-[1.16] tracking-tight lg:text-wrap lg:text-[4rem] lg:leading-[1.05]"
      >
        Swap, bridge and trade crypto across{' '}
        <strong className="font-semibold">30+ chains.</strong>
      </h1>
      <div className="w-full text-left [@media(scripting:none)]:hidden">
        <UnifiedSwap chainId={ChainId.ETHEREUM} />
      </div>
      <noscript className="rounded-2xl border border-accent bg-secondary px-5 py-4 text-sm">
        Enable JavaScript to swap tokens and see live prices.
      </noscript>
      <p className="max-w-2xl text-pretty text-sm text-muted-foreground sm:text-base">
        Sushi routes swaps across DEXs for the best available rate.
        Non-custodial.
      </p>
      <a
        href="#products"
        className="mt-auto inline-flex items-center gap-1.5 py-1 text-sm text-muted-foreground transition-colors hover:text-primary"
      >
        Scroll to learn more <ArrowDown aria-hidden="true" className="size-3" />
      </a>
    </FadeInSection>
  )
}
