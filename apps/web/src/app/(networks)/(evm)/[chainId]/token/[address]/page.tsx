import {
  isSushiSwapChainId,
  type SushiSwapChainId,
} from '@sushiswap/graph-client/data-api'
import {
  getTokenInfo,
  getTokenList,
} from '@sushiswap/graph-client/data-api/queries'
import { unstable_cache } from 'next/cache'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next/types'
import { Suspense } from 'react'
import { type EvmAddress, type EvmChainId, EvmToken } from 'sushi/evm'
import { isAddress } from 'viem'
import { TokenPage as _TokenPage } from './_ui/token-page'

async function getTokenData(chainId: SushiSwapChainId, address: EvmAddress) {
  const [tokenInfoResult, tokenListResult] = await Promise.allSettled([
    getTokenInfo({ chainId, address }),
    getTokenList({ chainId, search: address }),
  ])

  if (tokenListResult.status !== 'fulfilled' || !tokenListResult.value[0]) {
    return null
  }

  return {
    token: new EvmToken(tokenListResult.value[0]),
    tokenInfo:
      tokenInfoResult.status === 'fulfilled' ? tokenInfoResult.value : null,
  }
}

export async function generateMetadata(props: {
  params: Promise<{ chainId: string; address: string }>
}): Promise<Metadata> {
  const params = await props.params
  const { chainId: _chainId, address } = params
  const chainId = +_chainId as EvmChainId

  if (!isSushiSwapChainId(chainId) || !isAddress(address, { strict: false })) {
    return {}
  }

  const data = await unstable_cache(
    () => getTokenData(chainId, address),
    ['token', `${chainId}:${address}`],
    { revalidate: 60 * 15 },
  )()

  if (!data) {
    return {}
  }

  const { token, tokenInfo } = data

  return {
    title: `BUY & SELL ${token.symbol}`,
    description: tokenInfo?.description,
  }
}

interface TokenPageProps {
  params: Promise<{ chainId: string; address: string }>
}

export default function TokenPage(props: TokenPageProps): React.JSX.Element {
  return (
    <Suspense fallback={null}>
      <TokenPageContent {...props} />
    </Suspense>
  )
}

async function TokenPageContent(props: TokenPageProps) {
  const params = await props.params
  const { chainId: _chainId, address } = params
  const chainId = +_chainId as EvmChainId

  if (!isSushiSwapChainId(chainId) || !isAddress(address, { strict: false })) {
    return notFound()
  }

  const data = await unstable_cache(
    async () => getTokenData(chainId, address),
    ['token', `${chainId}:${address}`],
    {
      revalidate: 60 * 15,
    },
  )()

  if (!data) {
    return notFound()
  }

  const { token, tokenInfo } = data

  return (
    <_TokenPage
      chainId={chainId}
      token={
        token && typeof token.toJSON === 'function' ? token.toJSON() : token
      }
      tokenInfo={tokenInfo}
    />
  )
}
