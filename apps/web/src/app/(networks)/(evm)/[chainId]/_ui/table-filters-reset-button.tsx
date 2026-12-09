'use client'

import { XMarkIcon } from '@heroicons/react/24/solid'
import { Button } from '@sushiswap/ui'
import { type FC, useCallback, useState, useTransition } from 'react'
import {
  useAvailablePoolProtocols,
  usePoolFilters,
  useSetPoolFilters,
} from 'src/app/(networks)/_ui/pools-filters-provider'

export const TableFiltersResetButton: FC = () => {
  const [isPending, startTransition] = useTransition()
  const { protocols, tokenSymbols, farmsOnly } = usePoolFilters()
  const availableProtocols = useAvailablePoolProtocols()
  const setFilters = useSetPoolFilters()

  const hasFilters =
    protocols.length !== availableProtocols.length ||
    tokenSymbols.length > 0 ||
    farmsOnly
  const [show, setShow] = useState(hasFilters)

  const reset = useCallback(() => {
    setShow(false)
    startTransition(() => {
      setFilters(undefined)
    })
  }, [setFilters])

  if (isPending ? show : hasFilters) {
    return (
      <Button
        onClick={reset}
        icon={XMarkIcon}
        iconPosition="end"
        variant="ghost"
        size="sm"
      >
        Reset
      </Button>
    )
  }

  return null
}
