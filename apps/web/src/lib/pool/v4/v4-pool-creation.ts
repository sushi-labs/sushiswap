import {
  getSushiSwapV4CurrencyAddress,
  getSushiSwapV4PoolKey,
  SUSHISWAP_V4_MAX_LP_FEE,
  SUSHISWAP_V4_MAX_TICK_SPACING,
  SUSHISWAP_V4_MIN_TICK_SPACING,
  type SushiSwapV4PoolKey,
} from 'src/lib/pool/v4/sdk'
import {
  EvmChainId,
  type EvmCurrency,
  SUSHISWAP_V4_CL_POOL_MANAGER,
  type SushiSwapV4ChainId,
} from 'sushi/evm'
import { zeroAddress } from 'viem'
import { isValidV4HookBitmap, type V4HookRegistration } from './v4-hook'

export interface V4FeeConfig {
  /** Static LP fee in hundredths of a basis point. */
  fee: number
  tickSpacing: number
}

export interface V4PoolCreationParams {
  chainId: SushiSwapV4ChainId
  currencyA: EvmCurrency | undefined
  currencyB: EvmCurrency | undefined
  feeConfig: V4FeeConfig | undefined
  hook?: V4HookRegistration
}

export function isValidV4FeeConfig({ fee, tickSpacing }: V4FeeConfig): boolean {
  return (
    Number.isInteger(fee) &&
    fee >= 0 &&
    fee <= SUSHISWAP_V4_MAX_LP_FEE &&
    Number.isInteger(tickSpacing) &&
    tickSpacing >= SUSHISWAP_V4_MIN_TICK_SPACING &&
    tickSpacing <= SUSHISWAP_V4_MAX_TICK_SPACING
  )
}

export function isV4NativeCurrencyEnabled(chainId: EvmChainId): boolean {
  // Arc's native and ERC-20 USDC share a balance and use the ERC-20 pool.
  return chainId !== EvmChainId.ARC
}

export function getV4CreationPoolKey({
  chainId,
  currencyA,
  currencyB,
  feeConfig,
  hook,
}: V4PoolCreationParams): SushiSwapV4PoolKey | undefined {
  if (
    !currencyA ||
    !currencyB ||
    currencyA.chainId !== chainId ||
    currencyB.chainId !== chainId ||
    !feeConfig ||
    !isValidV4FeeConfig(feeConfig) ||
    (hook &&
      (hook.address === zeroAddress || !isValidV4HookBitmap(hook.bitmap))) ||
    (!isV4NativeCurrencyEnabled(chainId) &&
      (currencyA.isNative || currencyB.isNative))
  ) {
    return undefined
  }

  const addressA = getSushiSwapV4CurrencyAddress(currencyA).toLowerCase()
  const addressB = getSushiSwapV4CurrencyAddress(currencyB).toLowerCase()
  if (
    addressA === addressB ||
    (addressA === zeroAddress && currencyA.isToken) ||
    (addressB === zeroAddress && currencyB.isToken)
  ) {
    return undefined
  }

  return getSushiSwapV4PoolKey({
    currencyA,
    currencyB,
    ...feeConfig,
    poolManager: SUSHISWAP_V4_CL_POOL_MANAGER[chainId],
    hooks: hook?.address,
    hooksRegistration: hook?.bitmap,
  })
}
