import {
  Badge,
  Currency,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@sushiswap/ui'
import { StellarCircle } from '@sushiswap/ui/icons/network/circle/stellar-circle'
import type { StellarToken } from 'sushi/stellar'

export function LiquidityPairCell({
  name,
  token0,
  token1,
  swapFee,
  isIncentivized,
}: {
  name: string
  token0: StellarToken
  token1: StellarToken
  swapFee: string
  isIncentivized?: boolean
}): React.JSX.Element {
  return (
    <div className="flex items-center gap-4">
      <div className="flex shrink-0">
        <Badge
          className="z-[11] rounded-full border-2 border-background"
          position="bottom-right"
          badgeContent={<StellarCircle width={14} height={14} />}
        >
          <Currency.IconList iconWidth={26} iconHeight={26}>
            <Currency.Icon disableLink currency={token0} />
            <Currency.Icon disableLink currency={token1} />
          </Currency.IconList>
        </Badge>
      </div>
      <div className="flex flex-col gap-1">
        <span className="whitespace-nowrap text-sm font-medium text-primary">
          {name}
        </span>
        <div className="flex items-center gap-1">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="whitespace-nowrap rounded-full bg-muted px-2 text-[10px] text-muted-foreground">
                  {swapFee}
                </span>
              </TooltipTrigger>
              <TooltipContent>Swap fee</TooltipContent>
            </Tooltip>
            {isIncentivized ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="rounded-full bg-green/20 px-2 text-[10px] text-green">
                    🧑‍🌾
                  </span>
                </TooltipTrigger>
                <TooltipContent>Farm rewards available</TooltipContent>
              </Tooltip>
            ) : null}
          </TooltipProvider>
        </div>
      </div>
    </div>
  )
}
