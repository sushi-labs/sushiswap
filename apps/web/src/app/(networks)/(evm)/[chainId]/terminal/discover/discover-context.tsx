'use client'
import type { TerminalPoolKey } from '@sushiswap/graph-client/data-api'
import { createContext, useContext } from 'react'
import type { EvmChainId } from 'sushi/evm'

export interface DiscoverRowContext {
  chainId: EvmChainId
  quickBuy: { amount: string; symbol: string }
  onQuickBuy: (pool: TerminalPoolKey) => void
}

/**
 * Values Discover's cells read without being baked into the column
 * definitions; new cell functions would remount every cell (and flash icons).
 */
export const DiscoverRowContext = createContext<DiscoverRowContext | null>(null)

export function useDiscoverRow(): DiscoverRowContext {
  const context = useContext(DiscoverRowContext)
  if (!context) throw new Error('Discover cells need a DiscoverRowContext')
  return context
}
