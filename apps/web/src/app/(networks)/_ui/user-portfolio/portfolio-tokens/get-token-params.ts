import type { PortfolioWalletToken } from '@sushiswap/graph-client/data-api'
import {
  getUnifiedSwapParams,
  isUnifiedSwapChainId,
  selectUnifiedSwapToken,
} from 'src/lib/swap/unified-swap'
import { type ChainId, getChainById } from 'sushi'
import {
  type EvmAddress,
  EvmChainId,
  evmNativeAddress,
  SUSHI,
  USDC,
} from 'sushi/evm'

const nativeAddressAliases: Partial<Record<ChainId, EvmAddress>> = {
  [EvmChainId.CELO]: '0x471ece3750da237f93b8e339c536989b8978a438',
  [EvmChainId.MANTLE]: '0xdeaddeaddeaddeaddeaddeaddeaddeaddead0000',
  [EvmChainId.POLYGON]: '0x0000000000000000000000000000000000001010',
}

type PortfolioToken = Pick<PortfolioWalletToken, 'chainId' | 'address'>

function hasSushiToken(chainId: ChainId): chainId is keyof typeof SUSHI {
  return Object.hasOwn(SUSHI, chainId)
}

export function getTokenParams(
  token: PortfolioToken,
  isNative: boolean,
): string {
  if (
    hasSushiToken(token.chainId) &&
    token.address.toLowerCase() === SUSHI[token.chainId].address.toLowerCase()
  ) {
    return new URLSearchParams({
      token1: SUSHI[token.chainId].address,
    }).toString()
  }

  return new URLSearchParams({
    token0: getPortfolioTokenParam(token, isNative),
  }).toString()
}

export function getPortfolioSellHref(
  token: PortfolioToken,
  isNative: boolean,
): string | undefined {
  const { chainId } = token
  if (!isUnifiedSwapChainId(chainId)) return undefined

  const params = selectUnifiedSwapToken(
    getUnifiedSwapParams('', chainId),
    'INPUT',
    chainId,
    getPortfolioTokenParam(token, isNative),
  )
  return `/${getChainById(chainId).key}/swap?${params.toString()}`
}

function getPortfolioTokenParam(
  { chainId, address }: PortfolioToken,
  isNative: boolean,
): PortfolioToken['address'] | 'NATIVE' {
  if (
    chainId === EvmChainId.ARC &&
    address.toLowerCase() === evmNativeAddress.toLowerCase()
  ) {
    return USDC[chainId].address
  }

  return isNative || address.toLowerCase() === nativeAddressAliases[chainId]
    ? 'NATIVE'
    : address
}
