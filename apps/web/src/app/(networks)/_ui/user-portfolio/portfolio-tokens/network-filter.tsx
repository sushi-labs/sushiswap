import {
  classNames,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@sushiswap/ui'
import { NetworkIcon } from '@sushiswap/ui/icons/network-icon'
import type { ReactElement, ReactNode } from 'react'
import { type ChainId, getChainById } from 'sushi'

export type NetworkFilterType = 'All' | ChainId

export function NetworkFilter<T extends NetworkFilterType>({
  options,
  selectedChainId,
  onSelectChainId,
  onOpenChange,
  renderOptionSuffix,
  triggerClassName = '!rounded-lg',
  showNetworkName = false,
}: {
  selectedChainId: T
  onSelectChainId: (chainId: T) => void
  options: T[]
  onOpenChange?: (open: boolean) => void
  renderOptionSuffix?: (chainId: T) => ReactNode
  triggerClassName?: string
  showNetworkName?: boolean
}): ReactElement {
  return (
    <Select
      value={String(selectedChainId)}
      onOpenChange={onOpenChange}
      onValueChange={(value) => {
        const option = options.find((option) => String(option) === value)
        if (option !== undefined) onSelectChainId(option)
      }}
    >
      <SelectTrigger
        aria-label="Filter by network"
        className={classNames(
          '!w-fit shrink-0 !border-0 text-sm !bg-muted focus:!border-pink',
          triggerClassName,
        )}
      >
        {selectedChainId === 'All' ? (
          'All'
        ) : (
          <div className="flex items-center gap-2">
            <NetworkIcon chainId={selectedChainId} width={16} height={16} />
            {showNetworkName && (
              <span className="max-sm:sr-only">
                {getChainById(selectedChainId).name}
              </span>
            )}
          </div>
        )}
      </SelectTrigger>

      <SelectContent
        collisionPadding={32}
        className="dark:!bg-black/30 bg-white/30 backdrop-blur-2xl"
      >
        {options.map((option) => (
          <SelectItem
            key={option}
            value={String(option)}
            className={renderOptionSuffix && '[&>span:last-child]:w-full'}
          >
            <span className="flex items-center gap-2">
              {option !== 'All' && (
                <NetworkIcon chainId={option} width={16} height={16} />
              )}
              {option === 'All' ? 'All' : getChainById(option).name}
              {renderOptionSuffix?.(option)}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
