'use client'

import { hydrateV3Pool, type RawV3Pool } from '@sushiswap/graph-client/data-api'
import {
  Button,
  Container,
  LinkInternal,
  Message,
  Separator,
} from '@sushiswap/ui'
import { type ReactElement, useMemo } from 'react'
import { LiquidityAllocationCard } from 'src/lib/components/liquidity-allocation-card'
import { useConcentratedLiquidityPoolStats } from 'src/lib/hooks/react-query/pools/use-concentrated-liquidity-pool-stats'
import { useRewardCampaigns } from 'src/lib/hooks/react-query/rewards/use-reward-campaigns'
import { useConcentratedLiquidityPoolReserves } from 'src/lib/wagmi/hooks/pools/hooks/use-concentrated-liquidity-pool-reserves'
import { getEvmChainById, isMerklChainId } from 'sushi/evm'
import { PoolStatisticsCharts } from '~evm/[chainId]/pool/_ui/pool-statistics-charts'
import { PoolStatsCard } from '~evm/[chainId]/pool/_ui/pool-stats-card'
import { KatanaStakingMessage } from '../../_ui/katana-staking-message'
import { LiquidityDepthWidget } from './liquidity-depth-widget'
import { PoolRewardDistributionsCard } from './pool-reward-distributions-card'
import { PoolTransactionsV3 } from './pool-transactions-v3'

export function PoolPageV3({
  pool: rawPool,
}: {
  pool: RawV3Pool
}): ReactElement {
  const pool = useMemo(() => hydrateV3Pool(rawPool), [rawPool])

  const { chainId, address } = pool

  const { data: poolStats } = useConcentratedLiquidityPoolStats({
    chainId,
    address,
  })
  const liquidityUSD =
    poolStats && Number.isFinite(poolStats.liquidityUSD)
      ? poolStats.liquidityUSD
      : pool.liquidityUSD
  const volumeStats =
    poolStats && Number.isFinite(poolStats.volumeUSD1d) ? poolStats : pool
  const feeStats =
    poolStats && Number.isFinite(poolStats.feesUSD1d) ? poolStats : pool

  const { data: rewardsData, isLoading: rewardsLoading } = useRewardCampaigns({
    pool: address,
    chainId,
    enabled: isMerklChainId(chainId),
  })

  const { data: reserves, isLoading: isReservesLoading } =
    useConcentratedLiquidityPoolReserves({
      pool,
      chainId,
    })

  return (
    <Container
      maxWidth="7xl"
      className="flex flex-col gap-4 md:pt-8 border-t border-transparent md:border-accent"
    >
      {pool.hasEnabledSteerVault && (
        <Message
          variant="info"
          size="sm"
          className="mb-4 flex flex-col md:flex-row items-center gap-4 justify-between"
        >
          <p>
            {`This pool has been activated to leverage our liquidity vault feature. Liquidity Vaults are designed to optimize the
        allocation of liquidity within customized price ranges, thereby improving trading efficiency. They achieve
        this by enhancing liquidity depth around the current price, which results in higher fee earnings for liquidity
        providers (LPs) and allows the market to dictate the distribution of LPs' positions based on rational
        decisions.`}
          </p>
          <LinkInternal
            shallow={true}
            href={`/${getEvmChainById(chainId).key}/pool/v3/${address}/smart`}
            className="w-full md:w-fit"
          >
            <Button className="w-full md:w-fit">
              Create Liquidity Vault Position
            </Button>
          </LinkInternal>
        </Message>
      )}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[1fr_45%]">
        <PoolStatisticsCharts
          pool={pool}
          depthChart={<LiquidityDepthWidget pool={pool} />}
        />
        <div className="flex flex-col gap-6">
          <LiquidityAllocationCard
            title="Pool Liquidity"
            amount0={reserves?.[0]}
            amount1={reserves?.[1]}
            totalUSD={Number.isFinite(liquidityUSD) ? liquidityUSD : null}
            isLoading={isReservesLoading}
          />
          <PoolStatsCard
            stats={{
              volumeUSD1d: volumeStats.volumeUSD1d,
              volumeUSD1dChange: volumeStats.volumeUSD1dChange,
              feesUSD1d: feeStats.feesUSD1d,
              feesUSD1dChange: feeStats.feesUSD1dChange,
            }}
          />
        </div>
      </div>
      <div className="py-4">
        <Separator />
      </div>
      <KatanaStakingMessage pool={address} chainId={chainId} />
      <PoolRewardDistributionsCard
        pool={pool}
        isLoading={rewardsLoading}
        rewardsData={rewardsData}
      />
      <PoolTransactionsV3 pool={pool} poolAddress={address} />
    </Container>
  )
}
