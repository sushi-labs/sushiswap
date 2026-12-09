import {
  type GlobalSearchPool,
  type GlobalSearchToken,
  isSushiSwapV4ChainId,
} from '@sushiswap/graph-client/data-api'
import { isSupportedChainId } from 'src/config'
import { getPoolHref } from 'src/lib/pool/pool-href'
import { getChainById, getNativeAddress, isAddressEqual } from 'sushi'
import {
  isEvmAddress,
  isEvmChainId,
  isSushiSwapV2ChainId,
  isSushiSwapV3ChainId,
} from 'sushi/evm'
import { isStellarContractAddress, StellarChainId } from 'sushi/stellar'
import { isSvmAddress, isSvmChainId } from 'sushi/svm'
import { isHash, zeroAddress } from 'viem'
import {
  getDefaultCurrency,
  getQuoteCurrency,
} from '~evm/[chainId]/(trade)/_ui/derivedstate-swap-helpers'

export function getGlobalSearchTokenHref({
  address,
  chainId,
}: Pick<GlobalSearchToken, 'address' | 'chainId'>): string | undefined {
  if (chainId === StellarChainId.STELLAR) {
    return isStellarContractAddress(address)
      ? `/stellar/swap?token1=${address.toUpperCase()}`
      : undefined
  }

  if (
    !isSupportedChainId(chainId) ||
    !(
      (isEvmChainId(chainId) && isEvmAddress(address)) ||
      (isSvmChainId(chainId) && isSvmAddress(address))
    )
  ) {
    return undefined
  }

  // Global search can return the zero address for a native EVM currency.
  const isNative =
    (isEvmChainId(chainId) && address === zeroAddress) ||
    isAddressEqual(address, getNativeAddress(chainId))
  const token1 = isNative ? 'NATIVE' : address
  const params = new URLSearchParams({ token1 })
  const defaultInput = getDefaultCurrency(chainId)
  if (token1 === defaultInput || isAddressEqual(token1, defaultInput)) {
    params.set('token0', getQuoteCurrency(chainId))
  }

  return `/${getChainById(chainId).key}/swap?${params}`
}

export function getGlobalSearchPoolHref(
  pool: Pick<GlobalSearchPool, 'chainId' | 'identifier' | 'protocol'>,
): string | undefined {
  const { chainId, identifier, protocol } = pool
  if (chainId === StellarChainId.STELLAR) {
    return protocol === 'SUSHISWAP_V3' && isStellarContractAddress(identifier)
      ? `/stellar/pool/${identifier.toUpperCase()}`
      : undefined
  }

  if (protocol === 'SUSHISWAP_V4') {
    return isSushiSwapV4ChainId(chainId) && isHash(identifier)
      ? getPoolHref({ chainId, protocol, address: identifier })
      : undefined
  }

  if (!isEvmAddress(identifier)) return undefined

  if (protocol === 'SUSHISWAP_V2' && isSushiSwapV2ChainId(chainId)) {
    return `/${getChainById(chainId).key}/pool/v2/${identifier}`
  }

  if (protocol === 'SUSHISWAP_V3' && isSushiSwapV3ChainId(chainId)) {
    return `/${getChainById(chainId).key}/pool/v3/${identifier}`
  }
}
