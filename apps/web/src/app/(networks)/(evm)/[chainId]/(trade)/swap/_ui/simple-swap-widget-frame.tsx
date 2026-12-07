'use client'

import { useParams } from 'next/navigation'
import type { ReactNode } from 'react'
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
}

export function SimpleSwapWidgetFrame({
  children,
  chainId: chainIdProp,
  loading,
}: SimpleSwapWidgetFrameProps) {
  const { chainId: chainIdParam } = useParams<{ chainId?: string }>()
  const chainId = chainIdProp ?? Number(chainIdParam)
  const swapPathname = isEvmChainId(chainId)
    ? `/${getChainById(chainId).key}/swap`
    : undefined

  return (
    <div className="flex flex-col gap-4">
      <SwapWidgetCard loading={loading}>
        <div className="flex items-center self-end w-full py-2 gap-1">
          <SwapModeButtons chainId={chainId} activePathname={swapPathname} />
          <SimpleSwapSettingsOverlay />
        </div>
        {children}
      </SwapWidgetCard>
      {isEvmChainId(chainId) ? <SimpleSwapBanner chainId={chainId} /> : null}
    </div>
  )
}
