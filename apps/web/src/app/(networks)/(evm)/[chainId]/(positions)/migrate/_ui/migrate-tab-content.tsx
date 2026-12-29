'use client'

import { useIsMounted } from '@sushiswap/hooks'
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Carousel,
  Container,
} from '@sushiswap/ui'
import type { FC } from 'react'
import { ConnectButton } from 'src/lib/wagmi/components/connect-button'
import { useConnection } from 'src/lib/wallet/hooks/use-connection'
import { isSushiSwapV3ChainId, type SushiSwapV2ChainId } from 'sushi/evm'
import { PositionCard, PositionCardSkeleton } from './position-card'
import { PositionCardList } from './position-card-list'

const MigrateTabContentPositions: FC<{ chainId: SushiSwapV2ChainId }> = ({
  chainId,
}) => {
  const { isConnected } = useConnection()

  if (!isConnected) {
    return (
      <Container maxWidth="7xl" className="px-4">
        <Card
          variant="outline"
          className="!bg-transparent md:!bg-secondary !border-transparent md:!border-accent"
        >
          <div className="flex flex-col justify-center gap-2 items-center min-h-[250px]">
            <p className="text-muted-foreground text-sm">
              Connect your wallet to migrate your positions.
            </p>
            <ConnectButton namespace="evm" />
          </div>
        </Card>
      </Container>
    )
  }

  return (
    <PositionCardList chainId={chainId}>
      {({ positions, isLoading }) => {
        if (!isLoading && positions.length === 0) {
          return (
            <Container maxWidth="7xl" className="px-4">
              <Card
                variant="outline"
                className="!bg-transparent md:!bg-secondary !border-transparent md:!border-accent"
              >
                <div className="flex flex-col justify-center gap-2 items-center min-h-[250px]">
                  <p className="text-muted-foreground text-sm">
                    No positions found for migration.
                  </p>
                </div>
              </Card>
            </Container>
          )
        }

        return !isLoading ? (
          <Carousel
            slideWidth={320}
            slides={positions.filter((position) =>
              isSushiSwapV3ChainId(position?.pool.chainId),
            )}
            render={(position) => <PositionCard position={position} />}
            containerWidth={1280}
            className="px-4"
          />
        ) : (
          <Container maxWidth="7xl" className="pt-4 px-4 pb-10 mx-auto">
            <PositionCardSkeleton />
          </Container>
        )
      }}
    </PositionCardList>
  )
}

export const MigrateTabContent: FC<{ chainId: SushiSwapV2ChainId }> = ({
  chainId,
}) => {
  const isMounted = useIsMounted()

  return (
    <div className="mb-40">
      <Container maxWidth="7xl" className="px-4 mx-auto">
        <CardHeader className="!px-0">
          <CardTitle>Migrate</CardTitle>
          <CardDescription>
            By migrating your liquidity positions, you will benefit from
            increased capital efficiency.
          </CardDescription>
        </CardHeader>
      </Container>
      {isMounted ? <MigrateTabContentPositions chainId={chainId} /> : null}
    </div>
  )
}
