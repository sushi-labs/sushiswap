import type {
  LaunchpadProvider,
  LaunchpadToken,
} from '@sushiswap/graph-client/data-api'
import type { EvmAddress } from 'sushi/evm'

export interface LaunchpadTokenByProvider {
  POOLS_FUN_V1: Extract<
    LaunchpadToken,
    { __typename: 'PoolsFunV1LaunchpadToken' }
  >
  POOLS_FUN_V2: Extract<
    LaunchpadToken,
    { __typename: 'PoolsFunV2LaunchpadToken' }
  >
  POOLS_FUN_V3: Extract<
    LaunchpadToken,
    { __typename: 'PoolsFunV3LaunchpadToken' }
  >
  SUSHI_V1: Extract<LaunchpadToken, { __typename: 'SushiV1LaunchpadToken' }>
  SUSHI_V2: Extract<LaunchpadToken, { __typename: 'SushiV2LaunchpadToken' }>
}

export type LaunchpadTokenFor<Provider extends LaunchpadProvider> =
  LaunchpadTokenByProvider[Provider]

/** Onchain launch info overrides indexed addresses without normalizing them. */
export type ManagedSushiV2LaunchpadToken = Omit<
  LaunchpadTokenFor<'SUSHI_V2'>,
  'creator' | 'feeReceiver'
> & {
  creator: EvmAddress
  feeReceiver: EvmAddress
}

export type ManagedLaunchpadToken =
  | Exclude<LaunchpadToken, { __typename: 'SushiV2LaunchpadToken' }>
  | ManagedSushiV2LaunchpadToken

export function getLaunchCreator(
  token: LaunchpadToken,
): LaunchpadToken['creator'] {
  return token.__typename === 'SushiV2LaunchpadToken'
    ? token.launchCreator
    : token.creator
}
