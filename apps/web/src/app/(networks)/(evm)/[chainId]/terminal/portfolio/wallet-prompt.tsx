import { Card, SkeletonBox } from '@sushiswap/ui'
import type { ReactNode } from 'react'

export function WalletPrompt({ children }: { children?: ReactNode }) {
  return (
    <Card className="flex flex-col items-center gap-4 p-10 text-center">
      <div className="flex flex-col gap-1">
        <h1 className="text-lg font-medium">Portfolio</h1>
        <p className="text-sm text-muted-foreground">
          Connect your terminal wallet to see your holdings.
        </p>
      </div>
      {children ?? (
        <SkeletonBox
          aria-label="Loading wallet"
          className="h-9 w-[81px] !rounded-full sm:w-[126px]"
        />
      )}
    </Card>
  )
}
