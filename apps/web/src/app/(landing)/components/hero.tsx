import { ArrowDown } from 'lucide-react'
import type { ReactElement } from 'react'
import { ChainId } from 'sushi'
import { UnifiedSwap } from '~evm/[chainId]/(trade)/swap/unified-swap'
import { FadeInSection } from './fade-in-section'

export function Hero(): ReactElement {
  return (
    <FadeInSection
      aria-labelledby="home-title"
      className="relative isolate flex flex-col items-center px-4 pb-12 pt-8 text-center lg:py-14"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden [@media(scripting:none)]:hidden"
      >
        <div className="absolute left-1/2 top-[222px] h-[360px] w-[420px] -translate-x-1/2 rounded-[50%] bg-pink/[0.14] blur-[90px] md:top-[180px] md:h-[420px] md:w-[760px] lg:top-[330px]" />
      </div>
      <h1
        id="home-title"
        className="mb-6 max-w-[60rem] text-[min(9.5vw,2.25rem)] leading-[1.167] tracking-[-0.035em] lg:mb-10 lg:text-[4rem] lg:leading-[1.05]"
      >
        Swap, bridge and trade crypto across{' '}
        <strong className="whitespace-nowrap font-semibold">30+ chains.</strong>
      </h1>
      <div className="w-full text-left [&_.bg-field]:rounded-[18px] [&_.bg-field]:py-2 md:[&_.bg-field]:py-3 [@media(scripting:none)]:hidden">
        <UnifiedSwap chainId={ChainId.ETHEREUM} />
      </div>
      <noscript className="rounded-2xl border border-accent bg-secondary px-5 py-4 text-sm">
        Enable JavaScript to swap tokens and see live prices.
      </noscript>
      <p className="mt-6 max-w-2xl text-[15px] leading-[22px] text-muted-foreground dark:text-[#cfcfcf] lg:text-[17px] lg:leading-[21px]">
        Sushi routes swaps across DEXs for the best available rate.
        Non-custodial.
      </p>
      <a
        href="#products"
        className="mt-3 inline-flex items-center gap-1 text-[13px] leading-4 text-muted-foreground transition-colors hover:text-primary dark:text-[#9a9a9a] dark:hover:text-primary lg:mt-6"
      >
        Scroll to learn more <ArrowDown aria-hidden="true" className="size-3" />
      </a>
    </FadeInSection>
  )
}
