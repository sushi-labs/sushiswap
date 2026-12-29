import type { EvmAddress } from 'sushi/evm'

export interface BalanceAccountIdentity {
  account: EvmAddress | undefined
  generation: number
}

export function isBalanceResponseCurrent(
  request: BalanceAccountIdentity,
  current: BalanceAccountIdentity,
): boolean {
  return (
    request.account === current.account &&
    request.generation === current.generation
  )
}
