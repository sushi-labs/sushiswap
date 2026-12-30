'use client'

// import { ChevronDownIcon } from '@heroicons/react/24/outline'
import type { SushiSwapChainId } from '@sushiswap/graph-client/data-api'
import {
  // Button,
  Card,
  // DropdownMenu,
  // DropdownMenuContent,
  // DropdownMenuGroup,
  // DropdownMenuItem,
  // DropdownMenuTrigger,
} from '@sushiswap/ui'
import { type ReactElement, useState } from 'react'
import type { EvmAddress } from 'sushi/evm'
import { PriceChart } from './price-chart'

type ChartType = 'Price' // | 'Volume' | 'TVL'

interface TokenChartProps {
  chainId: SushiSwapChainId
  address: EvmAddress<'n'>
}

export function TokenChart({
  chainId,
  address,
}: TokenChartProps): ReactElement {
  const [selectedChartType, _setSelectedChartType] =
    useState<ChartType>('Price')

  return (
    <Card variant="outline" className="min-w-0 overflow-hidden !rounded-3xl">
      <div className="flex items-center px-4 pb-3 pt-4 sm:px-6">
        <h3 className="font-medium text-lg">Price</h3>
        {/* <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm">
              {selectedChartType}
              <ChevronDownIcon aria-hidden="true" className="size-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuGroup>
              <DropdownMenuItem
                onClick={() => setSelectedChartType('Price')}
                className="cursor-pointer"
              >
                Price
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu> */}
      </div>

      {selectedChartType === 'Price' && (
        <PriceChart chainId={chainId} address={address} />
      )}
    </Card>
  )
}
