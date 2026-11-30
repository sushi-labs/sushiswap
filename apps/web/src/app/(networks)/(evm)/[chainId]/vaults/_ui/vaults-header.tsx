import { InformationCircleIcon } from '@heroicons/react/24/outline'
import type { ReactElement } from 'react'

export function VaultsHeader(): ReactElement {
  return (
    <header className="flex flex-col gap-2 md:gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl md:text-4xl font-medium">Vaults</h1>
        <a
          href="https://www.sushi.com/blog/faq-smart-pools"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground hover:text-primary md:text-sm"
        >
          <InformationCircleIcon aria-hidden="true" className="size-4" />
          How it works
        </a>
      </div>
      <p className="md:text-lg !max-w-[790px] text-muted-foreground">
        Deposit into liquidity pools. We manage the ranges so you can earn
        yield.
      </p>
    </header>
  )
}
