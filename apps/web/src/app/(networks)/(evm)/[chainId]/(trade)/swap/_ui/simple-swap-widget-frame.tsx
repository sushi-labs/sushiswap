'use client'

import { useParams } from 'next/navigation'
import type { ReactNode } from 'react'
import { useUnifiedSwap } from 'src/lib/swap/unified-swap-context'
import { type ChainId, getChainById } from 'sushi'
import { isEvmChainId } from 'sushi/evm'
import { SwapModeButtons } from '../../_ui/swap-mode-buttons'
import { SwapWidgetCard } from '../../_ui/swap-widget-card'
import { SimpleSwapBanner } from './simple-swap-banner'
import { SimpleSwapSettingsOverlay } from './simple-swap-settings-overlay'

interface SimpleSwapWidgetFrameProps {
  children: ReactNode
  chainId?: ChainId
  loading?: boolean
  mode?: 'swap' | 'limit'
}

export function SimpleSwapWidgetFrame({
  children,
  chainId: chainIdProp,
  loading,
  mode = 'swap',
}: SimpleSwapWidgetFrameProps) {
  const { chainId: chainIdParam } = useParams<{ chainId?: string }>()
  const embedded = useUnifiedSwap()?.embedded
  const chainId = chainIdProp ?? Number(chainIdParam)
  const activePathname = isEvmChainId(chainId)
    ? `/${getChainById(chainId).key}/${mode}`
    : undefined

  return (
    <div className="flex flex-col gap-4">
      <SwapWidgetCard loading={loading} hideHistory={mode === 'limit'}>
        <div className="flex items-center self-end w-full py-2 gap-1">
          <SwapModeButtons chainId={chainId} activePathname={activePathname} />
          {mode === 'swap' ? <SimpleSwapSettingsOverlay /> : null}
        </div>
        {children}
      </SwapWidgetCard>
      {!embedded && mode === 'swap' && isEvmChainId(chainId) ? (
        <SimpleSwapBanner chainId={chainId} />
      ) : null}
    </div>
  )
}
