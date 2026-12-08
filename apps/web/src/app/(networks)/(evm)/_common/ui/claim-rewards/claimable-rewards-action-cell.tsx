import {
  Button,
  buttonVariants,
  DialogClose,
  LinkInternal,
} from '@sushiswap/ui'
import type { Row } from '@tanstack/react-table'
import type { ReactNode } from 'react'
import type { ClaimableRewards } from 'src/lib/hooks/react-query'
import { Connect } from 'src/lib/wagmi/systems/checker/connect'
import { Network } from 'src/lib/wagmi/systems/checker/network'
import { getEvmChainById } from 'sushi/evm'

export function ClaimableRewardsActionCell({
  original,
  onClaim,
}: Row<ClaimableRewards> & {
  onClaim: (rewards: ClaimableRewards) => void
}): ReactNode {
  const href = `/${getEvmChainById(original.chainId).key}/pool`

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full md:w-[280px]">
      <Connect size="sm" fullWidth>
        <Network size="sm" fullWidth chainId={original.chainId} hideChainName>
          <Button size="sm" fullWidth onClick={() => onClaim(original)}>
            Claim Rewards
          </Button>
        </Network>
      </Connect>

      <DialogClose asChild>
        <LinkInternal
          href={href}
          className={buttonVariants({
            size: 'sm',
            variant: 'ghost',
            className: 'w-full',
          })}
        >
          View Positions
        </LinkInternal>
      </DialogClose>
    </div>
  )
}
