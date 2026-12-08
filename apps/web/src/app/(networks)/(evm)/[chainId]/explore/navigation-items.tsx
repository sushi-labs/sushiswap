'use client'
import {
  isPoolChainId,
  isSushiSwapChainId,
} from '@sushiswap/graph-client/data-api'
import {
  LinkInternal,
  Toggle,
  ToggleGroup,
  toggleVariants,
} from '@sushiswap/ui'
import { usePathname } from 'next/navigation'
import { type EvmChainId, getEvmChainById } from 'sushi/evm'
import { useCountState } from './count-provider'

const navigationToggleProps = { size: 'sm', variant: 'rounded' } as const

export function NavigationItems({
  chainId,
}: {
  chainId: EvmChainId
}): React.ReactElement {
  const chainKey = getEvmChainById(chainId).key
  const pathname = usePathname()
  const {
    state: { poolCount, tokenCount },
  } = useCountState()
  const items = [
    {
      id: 'tokens',
      label: 'Tokens',
      singularLabel: 'Token',
      count: tokenCount,
      disabled: !isSushiSwapChainId(chainId),
    },
    {
      id: 'pools',
      label: 'Pools',
      singularLabel: 'Pool',
      count: poolCount,
      disabled: !isPoolChainId(chainId),
    },
  ]
  const activeItem = items.find(({ id }) => pathname.includes(`/${id}`))

  return (
    <div className="flex items-center gap-2">
      <ToggleGroup variant={navigationToggleProps.variant}>
        {items.map((item) => (
          <NavigationItem
            key={item.id}
            pathname={`/${chainKey}/explore/${item.id}`}
            id={item.id}
            disabled={item.disabled}
            active={item === activeItem}
          >
            {item.label}
          </NavigationItem>
        ))}
      </ToggleGroup>
      {activeItem?.count !== undefined && (
        <span className="text-xs text-muted-foreground">
          {activeItem.count}{' '}
          {activeItem.count === 1 ? activeItem.singularLabel : activeItem.label}
        </span>
      )}
    </div>
  )
}

interface NavigationItemProps {
  pathname: string
  id: string
  active: boolean
  disabled?: boolean
  children: React.ReactNode
}

function NavigationItem({
  pathname,
  id,
  active,
  disabled = false,
  children,
}: NavigationItemProps): React.ReactElement {
  if (disabled) {
    return (
      <Toggle {...navigationToggleProps} pressed={active} disabled>
        {children}
      </Toggle>
    )
  }

  return (
    <LinkInternal
      id={id}
      testdata-id={`${id}-button`}
      aria-current={active ? 'page' : undefined}
      data-state={active ? 'on' : 'off'}
      className={toggleVariants(navigationToggleProps)}
      shallow={true}
      scroll={false}
      href={pathname}
    >
      {children}
    </LinkInternal>
  )
}
