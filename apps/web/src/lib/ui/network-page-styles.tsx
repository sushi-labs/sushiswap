'use client'

import { createContext, type ReactNode, useContext } from 'react'

const NetworkPageStylesContext = createContext(false)

export function usesNetworkPageStyles(segments: readonly string[]): boolean {
  return !segments.some(
    (segment) =>
      segment === 'perps' || segment === 'launchpad' || segment === 'launch',
  )
}

export function NetworkPageStylesProvider({
  children,
  enabled = true,
}: {
  children: ReactNode
  enabled?: boolean
}) {
  return (
    <NetworkPageStylesContext.Provider value={enabled}>
      {children}
    </NetworkPageStylesContext.Provider>
  )
}

export function useNetworkPageStyles(): boolean {
  return useContext(NetworkPageStylesContext)
}

export function useSecondaryButtonVariant(): 'ghost' | 'secondary' {
  return useNetworkPageStyles() ? 'ghost' : 'secondary'
}
