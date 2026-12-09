'use client'

import { MultiStepForm } from '@sushiswap/ui'
import type { ReactElement, ReactNode } from 'react'
import { SelectTokensWidget } from 'src/lib/components/select-tokens-widget'
import type { EvmAddress, EvmChainId, EvmCurrency } from 'sushi/evm'
import { PoolSetupSummary } from './pool-setup-summary'
import { SelectNetworkWidget } from './select-network-widget'
import { SelectPositionType } from './select-position-type'

interface CreateConcentratedPoolFormProps {
  version: 'v3' | 'v4'
  chainId: EvmChainId
  networks: readonly EvmChainId[]
  onNetworkSelect(chainId: EvmChainId): void
  token0: EvmCurrency | undefined
  token1: EvmCurrency | undefined
  setToken0(token: EvmCurrency): void
  setToken1(token: EvmCurrency): void
  includeNative: boolean
  feeAmount: number | undefined
  hookAddress?: EvmAddress
  canContinue: boolean
  feeSettings: ReactNode
  positionSettings: ReactNode
  positionLabel?: string
}

export function CreateConcentratedPoolForm({
  version,
  chainId,
  networks,
  onNetworkSelect,
  token0,
  token1,
  setToken0,
  setToken1,
  includeNative,
  feeAmount,
  hookAddress,
  canContinue,
  feeSettings,
  positionSettings,
  positionLabel = 'Set range and deposit',
}: CreateConcentratedPoolFormProps): ReactElement {
  return (
    <MultiStepForm
      progressLabel="Position setup progress"
      steps={[
        {
          id: 'pool',
          label: version === 'v4' ? 'Set up pool' : 'Select pair and fee',
          canContinue,
          editLabel: 'Edit pool setup',
          summary: (
            <PoolSetupSummary
              version={version === 'v3' ? 'V3' : 'V4'}
              token0={token0}
              token1={token1}
              chainId={chainId}
              feeAmount={feeAmount}
              hookAddress={hookAddress}
            />
          ),
          content: (
            <>
              <div className="grid gap-x-6 py-3 sm:grid-cols-2">
                <SelectPositionType chainId={chainId} positionType={version} />
                <SelectNetworkWidget
                  selectedNetwork={chainId}
                  onSelect={onNetworkSelect}
                  networks={networks}
                />
              </div>
              <div className="py-3">
                <SelectTokensWidget
                  chainId={chainId}
                  token0={token0}
                  token1={token1}
                  setToken0={setToken0}
                  setToken1={setToken1}
                  includeNative={includeNative}
                />
              </div>
              <div className="py-3">{feeSettings}</div>
            </>
          ),
        },
        {
          id: 'position',
          label: positionLabel,
          ariaLabel: 'Configure position',
          content: positionSettings,
        },
      ]}
    />
  )
}
