import { EVM_UI_FEE_DECIMAL } from 'src/config'
import { type Amount, type Fraction, Percent } from 'sushi'
import {
  type EvmAddress,
  type EvmCurrency,
  isLsd,
  isStable,
  isWrapOrUnwrap,
} from 'sushi/evm'

const FEE_WHITELIST = ['0xc6164db338890e7a5e05d8a066c4ad54379c5a33']

export function isAddressFeeWhitelisted(address: EvmAddress): boolean {
  return FEE_WHITELIST.includes(address.toLowerCase())
}

export function isSwapFeeWhitelisted(
  sender: EvmAddress,
  recipient: EvmAddress | undefined,
): boolean {
  return (
    isAddressFeeWhitelisted(sender) &&
    (!recipient || isAddressFeeWhitelisted(recipient))
  )
}

export function getEvmSwapFee({
  fromToken,
  toToken,
  sender,
  recipient,
  fee = EVM_UI_FEE_DECIMAL,
}: {
  fromToken: EvmCurrency | undefined
  toToken: EvmCurrency | undefined
  sender?: EvmAddress
  recipient?: EvmAddress
  fee?: number
}): number {
  if (sender && isSwapFeeWhitelisted(sender, recipient)) return 0
  if (
    fromToken &&
    toToken &&
    (isWrapOrUnwrap({ from: fromToken, to: toToken }) ||
      (isStable(fromToken) && isStable(toToken)) ||
      (isLsd(fromToken) && isLsd(toToken)))
  ) {
    return 0
  }
  return fee
}

export function getEvmSwapFeeAmount(
  amount: Amount<EvmCurrency>,
  fee: number,
): Amount<EvmCurrency> {
  return amount.mul(
    new Percent({ numerator: Math.round(fee * 10_000), denominator: 10_000 }),
  )
}

export function formatEvmSwapFee(
  amount: Amount<EvmCurrency>,
  tokenOutPrice?: Fraction,
): string {
  if (amount.amount === 0n) return '$0'
  return tokenOutPrice
    ? `$${amount.mul(tokenOutPrice.asFraction).toSignificant(4)}`
    : `${amount.toSignificant(4)} ${amount.currency.symbol}`
}

export function getFeeString({
  fromToken,
  toToken,
  tokenOutPrice,
  minAmountOut,
  fee = EVM_UI_FEE_DECIMAL,
}: {
  fromToken: EvmCurrency
  toToken: EvmCurrency
  tokenOutPrice: Fraction | undefined
  minAmountOut: Amount<EvmCurrency>
  fee?: number
}): string {
  const rate = getEvmSwapFee({ fromToken, toToken, fee })
  if (rate <= 0) return '$0'
  return formatEvmSwapFee(
    getEvmSwapFeeAmount(minAmountOut, rate),
    tokenOutPrice,
  )
}
