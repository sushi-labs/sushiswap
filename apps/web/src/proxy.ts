import { trace } from '@opentelemetry/api'
import { type NextRequest, NextResponse } from 'next/server'
import { getChainById, getChainByKey, isChainId, isChainKey } from 'sushi'
import {
  getEvmChainById,
  isBladeChainId,
  isEvmChainId,
  isSushiSwapChainId,
} from 'sushi/evm'
import { SUPPORTED_NETWORKS } from './config'
import { isUnifiedSwapChainId } from './lib/swap/unified-swap'

export const config = {
  matcher: [
    '/swap/:path*',
    '/limit/:path*',
    '/dca/:path*',
    '/cross-chain-swap/:path*',
    '/pool',
    '/pools',
    '/explore',
    '/:chainId/swap/:path*',
    '/:chainId/limit/:path*',
    '/:chainId/dca/:path*',
    '/:chainId/cross-chain-swap/:path*',
    '/:chainId/stop-loss/:path*',
    '/:chainId/take-profit/:path*',
    '/:chainId/explore/:path*',
    '/:chainId/pool/:path*',
    '/:chainId/token/:path*',
    '/:chainId/launchpad/:path*',
    '/:chainId/terminal/:path*',
    '/:chainId/positions/:path*',
    '/:chainId/migrate',
    '/:chainId/rewards',
    '/:chainId/perps/:path*',
    '/perps',
    '/perps/portfolio',
    '/perps/referrals',
    '/perps/invite/:code',
  ],
}

async function _proxy(req: NextRequest) {
  const { pathname, searchParams, search } = req.nextUrl

  if (pathname.includes('/portal') || pathname.startsWith('/portal/')) {
    if (process.env.VERCEL_ENV === 'production') {
      //@dev VERCEL_ENV can be either production, preview, or development
      //@dev using VERCEL_ENV so that local development and preview deployments can access portal
      //@dev currently portal is not ready and we should not be showing it to users on prod
      return NextResponse.redirect(new URL(`/ethereum/swap`, req.url))
    }
    const portalMiddleware = (await import('./app/portal/middleware'))
      .portalMiddleware
    return portalMiddleware(req)
  }

  if (
    pathname === '/explore' ||
    pathname === '/pools' ||
    pathname === '/pool' ||
    pathname === '/token' ||
    pathname === '/swap' ||
    pathname === '/stop-loss' ||
    pathname === '/take-profit' ||
    pathname === '/limit' ||
    pathname === '/dca' ||
    pathname === '/cross-chain-swap'
  ) {
    const path = ['/explore', '/pools'].includes(pathname)
      ? 'explore/pools'
      : pathname.slice(1)

    const cookie = req.cookies.get('wagmi.store')
    if (cookie) {
      const wagmiState = JSON.parse(cookie.value)
      const chainId = wagmiState?.state?.chainId
      if (SUPPORTED_NETWORKS.includes(chainId)) {
        return NextResponse.redirect(
          new URL(`/${getEvmChainById(chainId).key}/${path}`, req.url),
        )
      }
    }
    return NextResponse.redirect(new URL(`/ethereum/${path}`, req.url))
  }

  const networkNameMatch = pathname.match(
    /([\w-]+)(?=\/swap|\/limit|\/dca|\/stop-loss|\/take-profit|\/cross-chain-swap|\/explore|\/pool|\/token|\/terminal|\/launchpad|\/positions|\/rewards|\/migrate)/,
  )
  if (networkNameMatch?.length) {
    let chain

    {
      const _chainId = Number.parseInt(networkNameMatch[0])
      if (isChainId(_chainId)) {
        chain = getChainById(_chainId)
      } else if (isChainKey(networkNameMatch[0])) {
        chain = getChainByKey(networkNameMatch[0])
      }
    }

    if (!chain) return NextResponse.next()

    const url = req.nextUrl.clone()

    const page = pathname.split('/')[2]

    if (page === 'terminal' && networkNameMatch[0] === String(chain.chainId))
      return NextResponse.next()

    if (page === 'explore') {
      const subPage = pathname.split('/')[3]
      if (subPage === 'pools') {
        if (
          !isSushiSwapChainId(chain.chainId) &&
          isBladeChainId(chain.chainId)
        ) {
          url.pathname = pathname.replace(
            '/explore/pools',
            '/explore/blade-pools',
          )
          return NextResponse.redirect(url)
        }
      }
    }

    if (page === 'swap') {
      if (
        search !== '' &&
        searchParams.has('token0') &&
        searchParams.has('token1')
      ) {
        const token0 = searchParams.get('token0')
        const token1 = searchParams.get('token1')
        const unified = isUnifiedSwapChainId(chain.chainId)
        const source = Number(searchParams.get('chainId0'))
        const chainId0 =
          unified && isUnifiedSwapChainId(source) ? source : chain.chainId
        const destination = Number(searchParams.get('chainId1'))
        const chainId1 =
          unified && isUnifiedSwapChainId(destination) ? destination : chainId0
        const sameToken =
          isEvmChainId(chainId0) || chain.type === 'mvm'
            ? token0?.toLowerCase() === token1?.toLowerCase()
            : token0 === token1

        // Identical addresses on different networks are different tokens.
        // Aptos keeps its existing same-chain validation outside unified swap.
        if (chainId0 === chainId1 && sameToken) {
          searchParams.delete('token0')
          searchParams.delete('token1')
          url.search = `?${searchParams.toString()}`
          return NextResponse.redirect(url)
        }
      }
    }

    if (page === 'cross-chain-swap') {
      if (search !== '' && searchParams.has('chainId1')) {
        const chainId1 = searchParams.get('chainId1')?.toLowerCase()

        // ChainIds cant be the same
        if (chain.chainId.toString() === chainId1) {
          searchParams.delete('chainId1')
          searchParams.delete('token0')
          searchParams.delete('token1')
          url.search = `?${searchParams.toString()}`
          return NextResponse.redirect(url)
        }
      }
    }

    // Solana swap has its own route entry so its initial client graph can stay
    // separate from EVM swap while both use the same shared widget.
    if (chain.type === 'svm' && page === 'swap') {
      return NextResponse.next()
    }

    // Stellar only piggybacks on the EVM trade layout for cross-chain-swap.
    if (
      chain.type === 'evm' ||
      chain.type === 'svm' ||
      (chain.type === 'stellar' && page === 'cross-chain-swap')
    ) {
      url.pathname = pathname.replace(chain.key, chain.chainId.toString())
    }

    return NextResponse.rewrite(url)
  }

  return NextResponse.next()
}

export async function proxy(req: NextRequest) {
  const response = await _proxy(req)
  const current = trace.getActiveSpan()

  if (current) {
    response.headers.set(
      'server-timing',
      `traceparent;desc="00-${current.spanContext().traceId}-${current.spanContext().spanId}-01"`,
    )
  }
  return response
}
