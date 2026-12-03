'use client'

import { ExclamationTriangleIcon } from '@heroicons/react/24/outline'
import {
  Button,
  Container,
  LinkExternal,
  LinkInternal,
  Message,
} from '@sushiswap/ui'
import type { FC } from 'react'
import { useAccount } from 'src/lib/wallet/hooks'
import { useMyUnmigratedLegacyPositions } from '~stellar/_common/lib/hooks/position/use-my-legacy-position'

export const MigrateBanner: FC = () => {
  const account = useAccount('stellar')

  const { positions } = useMyUnmigratedLegacyPositions({
    userAddress: account,
  })

  if (positions.length === 0) {
    return null
  }

  return (
    <Container maxWidth="7xl" className="px-4 pt-4">
      <Message
        variant="warning"
        size="sm"
        className="flex flex-col gap-4 !p-4 md:flex-row md:items-center md:justify-between"
      >
        <div className="flex items-start gap-3">
          <ExclamationTriangleIcon
            className="size-5 shrink-0"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p>
              <strong>We've released an upgrade across our pools.</strong> If
              you have existing positions, we recommend migrating soon.
              Unmigrated positions risk having your principal become restricted.
            </p>
            <p>
              Migrating allows you to collect any earned fees and continue with
              the same position and price range.
            </p>
            <p>
              If you are unable to withdraw your funds, please{' '}
              <LinkExternal
                href="https://sushi.com/discord"
                target="_blank"
                rel="noopener noreferrer"
              >
                create a ticket
              </LinkExternal>{' '}
              and we'll assist you with retrieval.
            </p>
          </div>
        </div>
        <Button
          asChild
          size="sm"
          variant="outline"
          className="self-start md:self-center md:shrink-0"
        >
          <LinkInternal href="/stellar/legacy-positions">
            Learn More and Migrate
          </LinkInternal>
        </Button>
      </Message>
    </Container>
  )
}
