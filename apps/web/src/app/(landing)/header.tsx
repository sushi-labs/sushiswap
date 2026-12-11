'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { type ReactElement, Suspense } from 'react'
import { HeaderShell } from 'src/app/(networks)/_ui/header-shell'
import { isUnifiedSwapChainId } from 'src/lib/swap/unified-swap'
import { WagmiHeaderComponents } from 'src/lib/wagmi/components/wagmi-header-components'
import { useHydratedChainId } from 'src/lib/wagmi/hooks/use-hydrated-chain-id'
import { ChainId } from 'sushi'
import { isEvmChainId } from 'sushi/evm'
import { Header as NetworkHeader } from '~evm/[chainId]/header'

function HomeHeader(): ReactElement {
  const searchParams = useSearchParams()
  const sourceChainId = Number(searchParams.get('chainId0'))
  const chainId = isUnifiedSwapChainId(sourceChainId)
    ? sourceChainId
    : ChainId.ETHEREUM

  function changeNetwork(network: ChainId): void {
    if (!isEvmChainId(network) || !isUnifiedSwapChainId(network)) return

    const { hash, pathname, search } = window.location
    if (pathname !== '/') return

    const params = new URLSearchParams(search)
    params.set('chainId0', String(network))
    params.set('chainId1', String(network))
    params.delete('token0')
    params.delete('token1')
    params.delete('swapAmount')
    window.history.pushState(null, '', `/?${params}${hash}`)
  }

  return (
    <HeaderShell
      chainId={chainId}
      rightElement={
        <WagmiHeaderComponents
          networks={undefined}
          selectedNetwork={chainId}
          onChange={changeNetwork}
        />
      }
    />
  )
}

export function Header(): ReactElement {
  const pathname = usePathname()
  const chainId = useHydratedChainId()

  if (pathname !== '/') return <NetworkHeader chainId={chainId} />

  return (
    <Suspense fallback={<NetworkHeader chainId={ChainId.ETHEREUM} />}>
      <HomeHeader />
    </Suspense>
  )
}
