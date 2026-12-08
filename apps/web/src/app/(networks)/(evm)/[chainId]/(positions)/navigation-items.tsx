'use client'

import { buttonVariants, LinkInternal } from '@sushiswap/ui'
import { usePathname, useSearchParams } from 'next/navigation'
import { isActivePathname } from 'src/app/_ui/pathname-button'
import { isV3MigrateChainId } from 'src/lib/wagmi/hooks/migrate/types'
import { type EvmChainId, getEvmChainById } from 'sushi/evm'

export function NavigationItems({ chainId }: { chainId: EvmChainId }) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const canMigrate = isV3MigrateChainId(chainId)
  const chainPath = `/${getEvmChainById(chainId).key}`
  const positionsPath = `${chainPath}/pool`
  const migratePath = `${chainPath}/migrate`
  const className = buttonVariants({
    variant: 'ghost',
    size: 'sm',
    className: 'aria-[current=page]:bg-muted',
  })

  return (
    <>
      <LinkInternal
        id="my-positions"
        testdata-id="my-positions-button"
        className={className}
        aria-current={
          isActivePathname(pathname, positionsPath) ? 'page' : undefined
        }
        shallow={true}
        scroll={false}
        href={`${positionsPath}?${searchParams.toString()}`}
      >
        My Positions
      </LinkInternal>
      {canMigrate ? (
        <LinkInternal
          id="migrate"
          testdata-id="migrate-button"
          className={className}
          aria-current={
            isActivePathname(pathname, migratePath) ? 'page' : undefined
          }
          shallow={true}
          scroll={false}
          href={`${migratePath}?${searchParams.toString()}`}
        >
          Migrate
        </LinkInternal>
      ) : null}
    </>
  )
}
