import type { EvmAddress } from 'sushi/evm'
import {
  BaseError,
  ExecutionRevertedError,
  encodeFunctionData,
  type PublicClient,
  parseAbi,
} from 'viem'
import { SUSHISWAP_V4_CL_HOOKS_REGISTRATION_OFFSET as offsets } from './sdk/constants'

const registrationCall = encodeFunctionData({
  abi: parseAbi([
    'function getHooksRegistrationBitmap() view returns (uint16)',
  ]),
  functionName: 'getHooksRegistrationBitmap',
})
const knownFlags = Object.values(offsets).reduce<number>(
  (bitmap, offset) => bitmap | (1 << offset),
  0,
)
const deltaCallbacks = [
  [offsets.beforeSwapReturnDelta, offsets.beforeSwap],
  [offsets.afterSwapReturnDelta, offsets.afterSwap],
  [offsets.afterAddLiquidityReturnDelta, offsets.afterAddLiquidity],
  [offsets.afterRemoveLiquidityReturnDelta, offsets.afterRemoveLiquidity],
]

export interface V4HookRegistration {
  address: EvmAddress
  bitmap: number
}

type V4HookReadResult =
  | { status: 'no-code' | 'invalid-registration' }
  | ({ status: 'valid' } & V4HookRegistration)

export function isValidV4HookBitmap(bitmap: number): boolean {
  return (
    Number.isInteger(bitmap) &&
    bitmap >= 0 &&
    bitmap <= knownFlags &&
    (bitmap & ~knownFlags) === 0 &&
    deltaCallbacks.every(
      ([delta, callback]) =>
        !(bitmap & (1 << delta)) || bitmap & (1 << callback),
    )
  )
}

export async function readV4HookRegistration(
  client: Pick<PublicClient, 'getBytecode' | 'call'>,
  address: EvmAddress,
  poolManager: EvmAddress,
): Promise<V4HookReadResult> {
  const code = await client.getBytecode({ address })
  if (!code || code === '0x') return { status: 'no-code' }

  try {
    const { data } = await client.call({
      to: address,
      account: poolManager,
      data: registrationCall,
      batch: false,
    })

    // Solidity decodes the first word and requires the high bits of uint16 to be zero.
    const word = data?.slice(0, 66)
    if (!word || !/^0x0{60}[0-9a-f]{4}$/i.test(word)) {
      return { status: 'invalid-registration' }
    }
    const bitmap = Number(word)
    return isValidV4HookBitmap(bitmap)
      ? { status: 'valid', address, bitmap }
      : { status: 'invalid-registration' }
  } catch (error) {
    if (
      error instanceof BaseError &&
      error.walk((cause) => cause instanceof ExecutionRevertedError)
    ) {
      return { status: 'invalid-registration' }
    }
    throw error
  }
}
