'use client'

import { createContext, type ReactNode, useContext } from 'react'

type UIAppearance = 'default' | 'perps'

const UIAppearanceContext = createContext<UIAppearance>('default')

export function UIAppearanceProvider({
  appearance,
  children,
}: {
  appearance: UIAppearance
  children: ReactNode
}) {
  return (
    <UIAppearanceContext.Provider value={appearance}>
      {children}
    </UIAppearanceContext.Provider>
  )
}

export function useUIAppearance(): UIAppearance {
  return useContext(UIAppearanceContext)
}
