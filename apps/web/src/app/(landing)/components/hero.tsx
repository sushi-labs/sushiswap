import { ArrowDown } from 'lucide-react'
import type { ReactElement } from 'react'
import { ChainId } from 'sushi'
import { UnifiedSwap } from '~evm/[chainId]/(trade)/swap/unified-swap'

export function Hero(): ReactElement {
  return (
    <section
      aria-labelledby="home-title"
      className="flex min-h-[calc(100svh-3.5rem)] flex-col items-center gap-5 px-4 pb-6 pt-4 md:pt-8 text-center lg:pt-12 lg:[@media(min-height:960px)]:gap-8 lg:[@media(min-height:960px)]:pb-14"
    >
      <h1
        id="home-title"
        className="max-w-[60rem] text-balance text-4xl leading-[1.16] tracking-tight lg:text-wrap lg:text-[4rem] lg:leading-[1.05]"
      >
        Swap, bridge and trade crypto across{' '}
        <strong className="font-semibold">30+ chains.</strong>
      </h1>
      <div className="w-full text-left">
        <UnifiedSwap chainId={ChainId.ETHEREUM} />
      </div>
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
    </section>
  )
}
