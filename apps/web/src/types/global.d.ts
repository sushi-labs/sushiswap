import type {
  AddressFor as _AddressFor,
  CurrencyFor as _CurrencyFor,
  NativeFor as _NativeFor,
  TokenFor as _TokenFor,
  TxHashFor as _TxHashFor,
  CurrencyMetadata,
} from 'sushi'
import type { EvmAddress, EvmChainId, EvmCurrency, EvmToken } from 'sushi/evm'
import type {
  StellarAccountAddress,
  StellarChainId,
  StellarContractAddress,
} from 'sushi/stellar'
import type { SvmAddress, SvmChainId, SvmCurrency, SvmToken } from 'sushi/svm'

export declare global {
  type WalletAddressFor<
    TChainId extends EvmChainId | SvmChainId | StellarChainId,
  > = TChainId extends EvmChainId
    ? EvmAddress<'n'>
    : TChainId extends StellarChainId
      ? StellarAccountAddress
      : SvmAddress

  type ContractAddressFor<
    TChainId extends EvmChainId | SvmChainId | StellarChainId,
  > = TChainId extends StellarChainId
    ? StellarContractAddress
    : _AddressFor<TChainId>

  type AddressFor<TChainId extends EvmChainId | SvmChainId | StellarChainId> =
    _AddressFor<TChainId>

  type NativeFor<
    TChainId extends EvmChainId | SvmChainId,
    Metadata extends CurrencyMetadata = CurrencyMetadata,
  > = _NativeFor<TChainId, Metadata>

  type TokenFor<
    TChainId extends EvmChainId | SvmChainId | StellarChainId,
    Metadata extends CurrencyMetadata = CurrencyMetadata,
  > = _TokenFor<TChainId, Metadata>

  type CurrencyFor<
    TChainId extends EvmChainId | SvmChainId | StellarChainId,
    Metadata extends CurrencyMetadata = CurrencyMetadata,
  > = _CurrencyFor<TChainId, Metadata>

  type TxHashFor<TChainId extends EvmChainId | SvmChainId | StellarChainId> =
    _TxHashFor<TChainId>

  interface String {
    toLowerCase<T extends string>(
      this: T,
    ): T extends EvmAddress ? EvmAddress<'n'> : string
  }
}
