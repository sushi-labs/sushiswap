'use client'

import { hydrateV3Pool, type RawV3Pool } from '@sushiswap/graph-client/data-api'
import {
  Button,
  Card,
  CardContent,
  CardCurrencyAmountItem,
  CardDescription,
  CardGroup,
  CardHeader,
  CardLabel,
  CardTitle,
  Container,
  classNames,
  LinkInternal,
  Message,
  Separator,
} from '@sushiswap/ui'
import { type FC, useMemo } from 'react'
import { useConcentratedLiquidityPoolStats } from 'src/lib/hooks/react-query/pools/use-concentrated-liquidity-pool-stats'
import { useRewardCampaigns } from 'src/lib/hooks/react-query/rewards/use-reward-campaigns'
import { useTokenAmountDollarValues } from 'src/lib/hooks/use-token-amount-dollar-values'
import { useConcentratedLiquidityPoolReserves } from 'src/lib/wagmi/hooks/pools/hooks/use-concentrated-liquidity-pool-reserves'
import { formatUSD } from 'sushi'
import { getEvmChainById, isMerklChainId } from 'sushi/evm'
import { ConcentratedLiquidityProvider } from '~evm/[chainId]/_ui/concentrated-liquidity-provider'
import { KatanaStakingMessage } from '../../_ui/katana-staking-message'
import { PoolRewardDistributionsCard } from './pool-reward-distributions-card'
import { PoolTransactionsV3 } from './pool-transactions-v3'
import { StatisticsChartsV3 } from './statistics-chart-v3'

function formatPoolUSD(value: number | undefined): string {
  return value !== undefined && Number.isFinite(value) ? formatUSD(value) : '—'
}

function PoolDailyStat({
  label,
  value,
  change,
}: {
  label: string
  value: number
  change: number
}) {
  return (
    <div>
      <CardLabel>{label}</CardLabel>
      <div className="text-xl font-semibold">
        {formatPoolUSD(value)}
        {Number.isFinite(value) && Number.isFinite(change) && (
          <span
            className={classNames(
              'ml-1 text-xs',
              change > 0 ? 'text-green' : 'text-red',
            )}
          >
            ({change.toFixed(2)}%)
          </span>
        )}
      </div>
    </div>
  )
}

const PoolPageV3: FC<{ pool: RawV3Pool }> = ({ pool }) => {
  return (
    <ConcentratedLiquidityProvider>
      <Pool pool={pool} />
    </ConcentratedLiquidityProvider>
  )
}

const Pool: FC<{ pool: RawV3Pool }> = ({ pool: rawPool }) => {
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
  const [reserve0USD, reserve1USD] = useTokenAmountDollarValues({
    chainId,
    amounts: reserves,
  })

  return (
    <Container maxWidth="5xl" className="flex flex-col gap-4 px-4">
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
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <StatisticsChartsV3 address={address} chainId={chainId} pool={pool} />
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Pool Liquidity</CardTitle>
              <CardDescription>{formatPoolUSD(liquidityUSD)}</CardDescription>
            </CardHeader>
            <CardContent>
              <CardGroup>
                <CardLabel>Tokens</CardLabel>
                <CardCurrencyAmountItem
                  isLoading={isReservesLoading}
                  amount={reserves?.[0]}
                  fiatValue={formatPoolUSD(reserve0USD)}
                />
                <CardCurrencyAmountItem
                  isLoading={isReservesLoading}
                  amount={reserves?.[1]}
                  fiatValue={formatPoolUSD(reserve1USD)}
                />
              </CardGroup>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>
                <div className="flex flex-col justify-between md:flex-row gap-y-4">
                  Statistics
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-3">
                <PoolDailyStat
                  label="Volume (24h)"
                  value={volumeStats.volumeUSD1d}
                  change={volumeStats.volumeUSD1dChange}
                />
                <PoolDailyStat
                  label="Fees (24h)"
                  value={feeStats.feesUSD1d}
                  change={feeStats.feesUSD1dChange}
                />
              </div>
            </CardContent>
          </Card>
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

export { PoolPageV3 }
