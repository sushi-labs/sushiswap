'use client'

import { ChevronDownIcon } from '@heroicons/react-v1/solid'
import { useMutationObserver } from '@sushiswap/hooks'
import {
  Button,
  Chip,
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Label,
  Popover,
  PopoverContent,
  PopoverPrimitive,
  PopoverTrigger,
} from '@sushiswap/ui'
import { CheckIcon } from '@sushiswap/ui/icons/check-icon'
import React, { type FC, useCallback, useState, useTransition } from 'react'
import {
  type PoolFilterProtocol,
  useAvailablePoolProtocols,
  usePoolFilters,
  useSetPoolFilters,
} from 'src/app/(networks)/_ui/pools-filters-provider'
import { PROTOCOL_MAP } from 'src/lib/constants'
import { SushiSwapProtocol } from 'sushi/evm'

const POOL_DESCRIPTIONS = {
  [SushiSwapProtocol.SUSHISWAP_V4]:
    'Concentrated liquidity pools with configurable fees and support for native tokens.',
  [SushiSwapProtocol.SUSHISWAP_V3]:
    'A pool type known as concentrated liquidity, which maximizes capital efficiency by providing the liquidity in a pre-defined range around the current price of the pair. If a user’s position moves out of range, it will not be capturing fees and will need to adjust their range or wait for the price to return to it.',
  [SushiSwapProtocol.SUSHISWAP_V2]:
    'The traditional pool type with a fixed fee of .30% that utilizes a constant product formula to ensure a 50/50 composition of each asset in the pool.',
}

export const TableFiltersPoolType: FC = () => {
  const [pending, startTransition] = useTransition()
  const [open, setOpen] = useState(false)
  const { protocols } = usePoolFilters()
  const availableProtocols = useAvailablePoolProtocols()
  const setFilters = useSetPoolFilters()
  const [peekedProtocol, setPeekedProtocol] = useState<PoolFilterProtocol>()
  const [localValue, setValues] = useState<PoolFilterProtocol[]>([])
  const previewProtocol = peekedProtocol ?? availableProtocols[0]

  const selectedProtocols = pending ? localValue : protocols
  const values =
    selectedProtocols.length === availableProtocols.length
      ? []
      : selectedProtocols

  const protocolHandler = useCallback(
    (item: PoolFilterProtocol) => {
      const nextValues = values.includes(item)
        ? values.filter((protocol) => protocol !== item)
        : [...values, item]
      setValues(nextValues)

      startTransition(() => {
        setFilters((prev) => ({
          ...prev,
          protocols:
            nextValues.length === availableProtocols.length ? [] : nextValues,
        }))
      })
    },
    [availableProtocols.length, setFilters, values],
  )

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          icon={ChevronDownIcon}
          aria-label="Select a protocol"
          variant="ghost"
          role="combobox"
          size="sm"
          aria-expanded={open}
          iconPosition="end"
          className="!text-muted-foreground"
        >
          {values.length > 0 ? (
            <div className="flex gap-1">
              {availableProtocols
                .filter((option) => values.includes(option))
                .map((option) => (
                  <Chip variant="secondary" key={option}>
                    {PROTOCOL_MAP[option]}
                  </Chip>
                ))}
            </div>
          ) : (
            <span>All types</span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="!w-[unset] !p-0 !bg-background">
        <HoverCard>
          {previewProtocol && (
            <PopoverPrimitive.Portal>
              <HoverCardContent
                side="left"
                align="start"
                forceMount
                className="hidden md:block w-[240px]"
              >
                <div className="flex flex-col gap-2">
                  <Label>{PROTOCOL_MAP[previewProtocol]}</Label>
                  <div className="text-sm text-muted-foreground">
                    {POOL_DESCRIPTIONS[previewProtocol]}
                  </div>
                </div>
              </HoverCardContent>
            </PopoverPrimitive.Portal>
          )}
          <Command className="flex items-center gap-1">
            <CommandList>
              <HoverCardTrigger />
              <CommandGroup>
                {availableProtocols.map((protocol) => (
                  <ProtocolItem
                    selected={values}
                    key={protocol}
                    protocol={protocol}
                    onPeek={setPeekedProtocol}
                    onSelect={() => protocolHandler(protocol)}
                  />
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </HoverCard>
      </PopoverContent>
    </Popover>
  )
}

interface ProtocolItemProps {
  protocol: PoolFilterProtocol
  onSelect: () => void
  selected: PoolFilterProtocol[]
  onPeek: (protocol: PoolFilterProtocol) => void
}

const ProtocolItem: FC<ProtocolItemProps> = ({
  selected,
  protocol,
  onSelect,
  onPeek,
}) => {
  const ref = React.useRef<HTMLDivElement>(null)

  useMutationObserver(ref, (mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'attributes') {
        if (mutation.attributeName === 'aria-selected') {
          onPeek(protocol)
        }
      }
    }
  })

  return (
    <CommandItem
      ref={ref}
      key={protocol}
      value={protocol}
      onSelect={onSelect}
      className="py-2 pl-8 pr-2 cursor-pointer  hover:bg-muted"
    >
      {selected.includes(protocol) ? (
        <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
          <CheckIcon
            strokeWidth={3}
            width={16}
            height={16}
            className="text-pink"
          />
        </span>
      ) : null}
      {PROTOCOL_MAP[protocol]}
    </CommandItem>
  )
}
