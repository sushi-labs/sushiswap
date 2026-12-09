'use client'

import {
  type SushiSwapV4ChainId,
  SushiSwapV4ChainIds,
} from '@sushiswap/graph-client/data-api'
import { Message } from '@sushiswap/ui'
import { useRouter } from 'next/navigation'
import { type ReactElement, useMemo, useState } from 'react'
import {
  isV4NativeCurrencyEnabled,
  isValidV4FeeConfig,
  useV4PoolForCreation,
  type V4FeeConfig,
} from 'src/lib/pool/v4'
import { useV4HookValidation } from 'src/lib/pool/v4/use-v4-hook-validation'
import { getEvmChainById, SushiSwapProtocol } from 'sushi/evm'
import {
  ConcentratedLiquidityProvider,
  useConcentratedMintActionHandlers,
} from '~evm/[chainId]/_ui/concentrated-liquidity-provider'
import { CreateConcentratedPoolForm } from '../../../_ui/create-concentrated-pool-form'
import { PoolFormSession } from '../../../_ui/pool-form-session'
import { usePoolFormSearchParams } from '../../../_ui/use-pool-form-search-params'
import { SelectV4PoolConfigWidget } from '../../_ui/select-v4-pool-config-widget'
import { useV4DerivedMintInfo } from '../../_ui/use-v4-derived-mint-info'
import { V4LiquidityWidget } from '../../_ui/v4-liquidity-widget'
import { V4SelectPricesWidget } from '../../_ui/v4-select-prices-widget'
import { useV4FormCurrencies } from './use-v4-form-currencies'
import { V4HookAddressField } from './v4-hook-address-field'

export function AddV4PoolForm({
  chainId,
}: {
  chainId: SushiSwapV4ChainId
}): ReactElement {
  return (
    <PoolFormSession key={chainId}>
      <ConcentratedLiquidityProvider>
        <V4PoolForm chainId={chainId} />
      </ConcentratedLiquidityProvider>
    </PoolFormSession>
  )
}

function V4PoolForm({
  chainId,
}: {
  chainId: SushiSwapV4ChainId
}): ReactElement {
  const router = useRouter()
  const { resetMintState } = useConcentratedMintActionHandlers()
  const [searchParams, updateSearchParams] = usePoolFormSearchParams()
  const [hookAddress, setHookAddress] = useState('')
  const { validation, retry } = useV4HookValidation(chainId, hookAddress)
  const hook = validation.status === 'valid' ? validation : undefined
  const canUseHook = validation.status === 'none' || hook !== undefined
  const feeConfig = useMemo(() => getFeeConfig(searchParams), [searchParams])
  const { token0, token1, setToken0, setToken1, switchTokens } =
    useV4FormCurrencies({
      chainId,
      searchParams,
      updateSearchParams,
      onPairChange: resetMintState,
    })
  const {
    poolKey,
    poolId,
    data: pool,
    isLoading,
    error,
  } = useV4PoolForCreation({
    chainId,
    currencyA: token0,
    currencyB: token1,
    feeConfig: canUseHook ? feeConfig : undefined,
    hook,
  })
  const derived = useV4DerivedMintInfo({
    currencyA: token0,
    currencyB: token1,
    pool: error ? undefined : pool,
    isPoolLoading: isLoading,
    poolKey,
  })

  function selectFeeConfig(config: V4FeeConfig | undefined): void {
    if (
      config?.fee !== feeConfig?.fee ||
      config?.tickSpacing !== feeConfig?.tickSpacing
    ) {
      resetMintState()
      const params = new URLSearchParams(searchParams)
      if (config) {
        params.set('feeAmount', String(config.fee))
        params.set('tickSpacing', String(config.tickSpacing))
      } else {
        params.delete('feeAmount')
        params.delete('tickSpacing')
      }
      updateSearchParams(params)
    }
  }

  function changeHookAddress(address: string): void {
    if (address === hookAddress) return
    resetMintState()
    setHookAddress(address)
  }

  const chain = getEvmChainById(chainId)

  return (
    <CreateConcentratedPoolForm
      version="v4"
      chainId={chainId}
      networks={SushiSwapV4ChainIds}
      onNetworkSelect={(chainId) =>
        router.push(`/${getEvmChainById(chainId).key}/pool/v4/add`)
      }
      token0={token0}
      token1={token1}
      setToken0={setToken0}
      setToken1={setToken1}
      includeNative={isV4NativeCurrencyEnabled(chainId)}
      feeAmount={feeConfig?.fee}
      hookAddress={hook?.address}
      canContinue={Boolean(poolKey)}
      feeSettings={
        <div className="space-y-6">
          <SelectV4PoolConfigWidget
            config={feeConfig}
            setConfig={selectFeeConfig}
            disabled={!token0 || !token1}
          />
          <V4HookAddressField
            address={hookAddress}
            onAddressChange={changeHookAddress}
            validation={validation}
            retry={retry}
          />
        </div>
      }
      positionSettings={
        <>
          {!canUseHook ? (
            <Message size="sm" variant="warning">
              Edit the pool setup to check the hook again.
            </Message>
          ) : error ? (
            <Message size="sm" variant="warning">
              Pool state is unavailable. Refresh to try again.
            </Message>
          ) : pool ? (
            <Message size="sm" variant="muted">
              This pool already exists. Your deposit will create a position in
              it.
            </Message>
          ) : null}
          <div className="py-3">
            <V4SelectPricesWidget
              chainId={chainId}
              currencyA={token0}
              currencyB={token1}
              poolId={pool && !error ? poolId : undefined}
              derived={derived}
              switchTokens={switchTokens}
            />
          </div>
          <div className="py-3">
            <V4LiquidityWidget
              chainId={chainId}
              currencyA={token0}
              currencyB={token1}
              derived={derived}
              successLink={`/${chain.key}/explore/pools?protocols=${SushiSwapProtocol.SUSHISWAP_V4}`}
              successLinkText="Explore V4 pools"
            />
          </div>
        </>
      }
    />
  )
}

function getFeeConfig(params: URLSearchParams): V4FeeConfig | undefined {
  const fee = params.get('feeAmount')
  const tickSpacing = params.get('tickSpacing')
  if (!fee?.trim() || !tickSpacing?.trim()) return undefined

  const config = { fee: Number(fee), tickSpacing: Number(tickSpacing) }
  return isValidV4FeeConfig(config) ? config : undefined
}
