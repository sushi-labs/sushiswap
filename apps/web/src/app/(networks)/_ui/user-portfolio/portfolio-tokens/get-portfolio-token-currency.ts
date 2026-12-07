import type { PortfolioWalletToken } from '@sushiswap/graph-client/data-api'
import { getNativeAddress } from 'sushi'
import { EvmNative, EvmToken, isEvmAddress, isEvmChainId } from 'sushi/evm'
import {
  isStellarChainId,
  isStellarContractAddress,
  StellarToken,
} from 'sushi/stellar'
import { isSvmAddress, isSvmChainId, SvmNative, SvmToken } from 'sushi/svm'

export function getPortfolioTokenCurrency(
  token: PortfolioWalletToken,
): EvmNative | EvmToken | StellarToken | SvmNative | SvmToken | undefined {
  const { address, chainId, decimals, name, symbol } = token

  if (isEvmChainId(chainId) && isEvmAddress(address)) {
    return address === getNativeAddress(chainId)
      ? EvmNative.fromChainId(chainId)
      : new EvmToken({ address, chainId, decimals, name, symbol })
  }

  if (isSvmChainId(chainId) && isSvmAddress(address)) {
    return address === getNativeAddress(chainId)
      ? SvmNative.fromChainId(chainId)
      : new SvmToken({ address, chainId, decimals, name, symbol })
  }

  if (isStellarChainId(chainId) && isStellarContractAddress(address)) {
    return new StellarToken({ address, chainId, decimals, name, symbol })
  }
}
