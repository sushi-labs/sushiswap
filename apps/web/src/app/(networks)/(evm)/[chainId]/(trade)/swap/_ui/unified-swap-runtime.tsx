'use client'

import dynamic from 'next/dynamic'
import { usePathname, useSearchParams } from 'next/navigation'
import { type ReactElement, useEffect, useMemo } from 'react'
import { isSupportedChainId, type SupportedChainId } from 'src/config'
import { getNetworkKey, replaceNetworkSlug } from 'src/lib/network'
import { SwapTokenSelectorContext } from 'src/lib/swap/swap-token-selector-context'
import {
  getUnifiedSwapParams,
  isCurrentUnifiedSwapInput,
  isUnifiedSwapChainId,
  selectUnifiedSwapToken,
  switchUnifiedSwapTokens,
  type UnifiedSwapChainId,
  type UnifiedSwapDefaults,
} from 'src/lib/swap/unified-swap'
import {
  UnifiedSwapContext,
  type UnifiedSwapState,
} from 'src/lib/swap/unified-swap-context'
import { isValueTransferChainId } from 'src/lib/swap/value-transfer/types'
import { SanctionedAddressDialog } from 'src/lib/wagmi/components/sanctioned-address-dialog'
import { CheckerProvider } from 'src/lib/wagmi/systems/checker/provider'
import { EdgeProvider } from 'src/providers/edge-config-provider'
import { EvmChainId, isEvmChainId } from 'sushi/evm'
import { StellarChainId } from 'sushi/stellar'
import { UnifiedSwapExecutionProvider } from '../../cross-chain-swap/_ui/unified-swap-execution-provider'
import type { SwapEdgeConfig } from '../swap-edge-config'
import { SimpleSwapWidgetFrame } from './simple-swap-widget-frame'
import { SimpleSwapWidgetSkeleton } from './simple-swap-widget-skeleton'
import { UnifiedSwapTokenSelector } from './unified-swap-token-selector'

const EvmRuntime = dynamic(() =>
  import('./evm-simple-swap-runtime').then(
    (module) => module.EvmSimpleSwapRuntime,
  ),
)

const SvmRuntime = dynamic(() =>
  import('./svm-simple-swap-runtime').then(
    (module) => module.SvmSimpleSwapRuntime,
  ),
)

const StellarRuntime = dynamic(
  () =>
    import('./stellar-unified-swap-runtime').then(
      (module) => module.StellarUnifiedSwapRuntime,
    ),
  {
    loading: () => (
      <SimpleSwapWidgetSkeleton chainId={StellarChainId.STELLAR} />
    ),
  },
)

const CrossChainRuntime = dynamic(() =>
  import('./unified-cross-chain-swap-runtime').then(
    (module) => module.UnifiedCrossChainSwapRuntime,
  ),
)

interface UnifiedSwapRuntimeProps {
  defaultChainId: UnifiedSwapChainId
  defaultTokens?: UnifiedSwapDefaults
  embedded?: boolean
  swapConfig: SwapEdgeConfig
  crossChainConfig: Promise<SwapEdgeConfig>
}

export function UnifiedSwapRuntime({
  defaultChainId,
  defaultTokens,
  embedded = false,
  swapConfig,
  crossChainConfig,
}: UnifiedSwapRuntimeProps): ReactElement {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const form = useMemo<UnifiedSwapState>(() => {
    const params = getUnifiedSwapParams(
      searchParams.toString(),
      defaultChainId,
      defaultTokens,
    )
    const source = Number(params.get('chainId0'))
    const destination = Number(params.get('chainId1'))
    const chainId0 = isUnifiedSwapChainId(source) ? source : defaultChainId
    const chainId1 = isUnifiedSwapChainId(destination) ? destination : chainId0

    function update(next: URLSearchParams): void {
      history.pushState(null, '', `${pathname}?${next.toString()}`)
    }

    return {
      embedded,
      chainId0,
      chainId1,
      token0Param: params.get('token0') ?? undefined,
      token1Param: params.get('token1') ?? undefined,
      swapAmountString: params.get('swapAmount') ?? '',
      getStartedHref:
        pathname === '/'
          ? `/${getNetworkKey(chainId0)}/swap?${params}`
          : undefined,
      setAmount(amount) {
        if (
          window.location.pathname !== pathname ||
          !isCurrentUnifiedSwapInput(
            params,
            getUnifiedSwapParams(
              window.location.search,
              defaultChainId,
              defaultTokens,
            ),
          )
        )
          return
        const next = new URLSearchParams(params)
        if (amount) next.set('swapAmount', amount)
        else next.delete('swapAmount')
        update(next)
      },
      selectToken(side, chainId, token) {
        if (isUnifiedSwapChainId(chainId))
          update(selectUnifiedSwapToken(params, side, chainId, token))
      },
      selectPair(chainId, token0, token1) {
        const next = new URLSearchParams(params)
        if (chainId0 !== chainId || chainId === StellarChainId.STELLAR)
          next.delete('swapAmount')
        next.set('chainId0', String(chainId))
        next.set('chainId1', String(chainId))
        next.set('token0', token0)
        next.set('token1', token1)
        update(next)
      },
      switchTokens() {
        update(switchUnifiedSwapTokens(params))
      },
    }
  }, [searchParams, defaultChainId, defaultTokens, pathname, embedded])

  const { chainId0, chainId1 } = form
  const simpleSwap =
    chainId0 === chainId1 &&
    (isSupportedChainId(chainId0) || chainId0 === StellarChainId.STELLAR)
  const crossChainSwap =
    chainId0 !== chainId1 &&
    isValueTransferChainId(chainId0) &&
    isValueTransferChainId(chainId1)
  const resetToEthereum = !simpleSwap && !crossChainSwap

  useEffect(() => {
    if (
      window.location.pathname !== pathname ||
      new URLSearchParams(window.location.search).toString() !==
        searchParams.toString()
    )
      return
    const source = resetToEthereum ? EvmChainId.ETHEREUM : chainId0
    const sourcePathname =
      embedded || pathname === '/'
        ? pathname
        : replaceNetworkSlug(source, pathname)
    if (sourcePathname === pathname && !resetToEthereum) return

    let search = window.location.search
    if (resetToEthereum) {
      // The simple swap reads the URL directly. Reset the pair before mounting it.
      const next = new URLSearchParams(search)
      const defaults = getUnifiedSwapParams('', EvmChainId.ETHEREUM)
      for (const [key, value] of defaults) next.set(key, value)
      next.delete('swapAmount')
      search = `?${next}`
    }

    // Keep pending cross-chain tracking mounted when the source network changes.
    history.replaceState(
      null,
      '',
      `${sourcePathname}${search}${window.location.hash}`,
    )
  }, [chainId0, embedded, pathname, resetToEthereum, searchParams])

  return (
    <UnifiedSwapContext.Provider value={form}>
      <SwapTokenSelectorContext.Provider value={UnifiedSwapTokenSelector}>
        <CheckerProvider>
          {!isEvmChainId(defaultChainId) ? <SanctionedAddressDialog /> : null}
          <UnifiedSwapExecutionProvider>
            {simpleSwap ? (
              <SimpleSwapRuntime chainId={chainId0} config={swapConfig} />
            ) : crossChainSwap ? (
              <CrossChainRuntime chainId={chainId0} config={crossChainConfig} />
            ) : (
              <SimpleSwapWidgetSkeleton chainId={EvmChainId.ETHEREUM} />
            )}
          </UnifiedSwapExecutionProvider>
        </CheckerProvider>
      </SwapTokenSelectorContext.Provider>
    </UnifiedSwapContext.Provider>
  )
}

function SimpleSwapRuntime({
  chainId,
  config,
}: {
  chainId: SupportedChainId | typeof StellarChainId.STELLAR
  config: SwapEdgeConfig
}): ReactElement {
  if (chainId === StellarChainId.STELLAR)
    return <StellarRuntime config={config} />

  return (
    <EdgeProvider config={config}>
      <SimpleSwapWidgetFrame chainId={chainId}>
        {isEvmChainId(chainId) ? (
          <EvmRuntime key={chainId} chainId={chainId} />
        ) : (
          <SvmRuntime key={chainId} chainId={chainId} />
        )}
      </SimpleSwapWidgetFrame>
    </EdgeProvider>
  )
}
