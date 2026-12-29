import type { VariablesOf as TadaVariablesOf } from 'gql.tada'
import type { EvmAddress } from 'sushi/evm'

/**
 * The data API normalizes the addresses it receives, so while its responses
 * contain normalized EVM addresses, its inputs accept any casing.
 */
export type WithAnyAddressCasing<T> =
  T extends EvmAddress<'n'>
    ? EvmAddress
    : T extends string
      ? T
      : T extends object
        ? { [K in keyof T]: WithAnyAddressCasing<T[K]> }
        : T

export type VariablesOf<TDocument> = WithAnyAddressCasing<
  TadaVariablesOf<TDocument>
>
