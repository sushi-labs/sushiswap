import {
  type EvmChainId,
  type EvmCurrency,
  EvmNative,
  EvmToken,
  evmNativeAddress,
  type SerializedEvmToken,
} from 'sushi/evm'
import { isAddress, zeroAddress } from 'viem'

/**
 * A pool token as the pool queries serialize it. V4 pools can hold the native
 * currency directly, which the API reports under `evmNativeAddress`.
 */
export type RawPoolToken<TChainId extends EvmChainId = EvmChainId> = Omit<
  SerializedEvmToken,
  'type' | 'metadata' | 'chainId'
> & { chainId: TChainId }

export function toRawPoolToken<TChainId extends EvmChainId>(
  token: { address: string; name: string; symbol: string; decimals: number },
  chainId: TChainId,
): RawPoolToken<TChainId> {
  if (!isAddress(token.address, { strict: false })) {
    throw new Error('Invalid pool token address')
  }
  return {
    address: token.address,
    chainId,
    decimals: token.decimals,
    name: token.name,
    symbol: token.symbol,
  }
}

export function hydratePoolCurrency(token: RawPoolToken): EvmCurrency {
  const address = token.address.toLowerCase()
  return address === evmNativeAddress || address === zeroAddress
    ? EvmNative.fromChainId(token.chainId)
    : new EvmToken(token)
}
