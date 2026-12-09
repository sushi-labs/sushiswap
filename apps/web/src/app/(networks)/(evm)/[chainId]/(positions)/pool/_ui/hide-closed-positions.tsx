'use client'
import { Switch } from '@sushiswap/ui'
import { useId } from 'react'
import { usePositionFilters } from './position-filters-provider'

export const HideClosedPositions = () => {
  const id = useId()
  const {
    state: { tab, hideClosedPositions },
    mutate: { setHideClosedPositions },
  } = usePositionFilters()
  if (tab === 'v2') return null
  return (
    <div className="flex items-center gap-3 whitespace-nowrap">
      <label htmlFor={id} className="text-sm font-medium text-muted-foreground">
        Hide closed
      </label>
      <Switch
        id={id}
        checked={hideClosedPositions}
        onCheckedChange={setHideClosedPositions}
      />
    </div>
  )
}
