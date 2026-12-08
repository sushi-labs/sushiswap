'use client'

import { hydrateV2Pool, type RawV2Pool } from '@sushiswap/graph-client/data-api'
import {
  Card,
  CardContent,
  CardCurrencyAmountItem,
  CardDescription,
  CardGroup,
  CardHeader,
  CardLabel,
  CardTitle,
} from '@sushiswap/ui'
import { type FC, useMemo } from 'react'
import { incentiveRewardToToken } from 'src/lib/functions'
import { Amount } from 'sushi'

export const PoolRewards: FC<{ pool: RawV2Pool }> = ({ pool: rawPool }) => {
  const pool = useMemo(() => hydrateV2Pool(rawPool), [rawPool])

  const incentives = pool.incentives.filter(
    (incentive) => incentive.rewardPerDay > 0,
  )

  return (
    <Card variant="outline">
      <CardHeader>
        <CardTitle>Rewards</CardTitle>
        <CardDescription>
          Distributed to everyone who provides liquidity to this pool. <br />
        </CardDescription>
      </CardHeader>
      <CardContent>
        <CardGroup>
          <CardLabel>Tokens (per day)</CardLabel>
          {incentives.map((incentive, index) => {
            const amount = Amount.tryFromHuman(
              incentiveRewardToToken(pool.chainId, incentive),
              incentive.rewardPerDay.toString(),
            )
            return <CardCurrencyAmountItem key={index} amount={amount} />
          })}
        </CardGroup>
      </CardContent>
    </Card>
  )
}
