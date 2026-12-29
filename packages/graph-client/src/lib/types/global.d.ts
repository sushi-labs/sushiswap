import type { EvmAddress } from 'sushi/evm'

export declare global {
  interface String {
    toLowerCase<T extends string>(
      this: T,
    ): T extends EvmAddress ? EvmAddress<'n'> : string
  }
}
