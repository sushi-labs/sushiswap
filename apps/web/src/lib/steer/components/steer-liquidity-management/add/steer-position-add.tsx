'use client'

import { PlusIcon } from '@heroicons/react/24/solid'
import type { VaultV1 } from '@sushiswap/graph-client/data-api'
import { useIsMounted } from '@sushiswap/hooks'
import { Button, classNames, DialogTrigger, Switch } from '@sushiswap/ui'
import {
  type FC,
  type ReactNode,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import { APPROVE_TAG_ADD_STEER, Field } from 'src/lib/constants'
import { STEER_PERIPHERY_ADDRESS } from 'src/lib/steer/config'
import { Web3Input } from 'src/lib/wagmi/components/web3-input'
import { useWrapNative } from 'src/lib/wagmi/hooks/wnative/use-wrap-native'
import { Amounts } from 'src/lib/wagmi/systems/checker/amounts'
import { ApproveERC20 } from 'src/lib/wagmi/systems/checker/approve-erc20'
import { Connect } from 'src/lib/wagmi/systems/checker/connect'
import { Guard } from 'src/lib/wagmi/systems/checker/guard'
import { Network } from 'src/lib/wagmi/systems/checker/network'
import { CheckerProvider } from 'src/lib/wagmi/systems/checker/provider'
import { StockTokenRegion } from 'src/lib/wagmi/systems/checker/stock-token-region'
import { Success } from 'src/lib/wagmi/systems/checker/success'
import { useConnection } from 'src/lib/wallet/hooks/use-connection'
import { Amount } from 'sushi'
import {
  type EvmCurrency,
  EvmNative,
  isEvmWNativeSupported,
  WNATIVE,
} from 'sushi/evm'
import {
  useSteerPositionAddActions,
  useSteerPositionAddDerivedInfo,
  useSteerPositionAddState,
} from './steer-position-add-provider'
import { SteerPositionAddReviewModal } from './steer-position-add-review-modal'

interface SteerPositionAddProps {
  vault: VaultV1
  layout?: 'default' | 'dialog'
  allowNative?: boolean
  onConfirmed?: () => void
  renderSummary?: (amounts: (Amount<EvmCurrency> | undefined)[]) => ReactNode
}

export const SteerPositionAdd: FC<SteerPositionAddProps> = ({
  vault,
  layout = 'default',
  allowNative = false,
  onConfirmed,
  renderSummary,
}) => {
  const isMounted = useIsMounted()
  const { address, chainId } = useConnection()
  const nativeSwitchId = useId()
  const formRef = useRef<HTMLDivElement>(null)
  const [payWithNative, setPayWithNative] = useState(false)

  const {
    currencies,
    independentField,
    dependentField,
    parsedAmounts,
    isLoading,
  } = useSteerPositionAddDerivedInfo({
    vault,
  })
  const { onFieldAInput, onFieldBInput } = useSteerPositionAddActions()
  const { typedValue } = useSteerPositionAddState()

  const native = useMemo(
    () =>
      allowNative && isEvmWNativeSupported(vault.chainId)
        ? EvmNative.fromChainId(vault.chainId)
        : undefined,
    [allowNative, vault.chainId],
  )
  const wrappedNative = native && WNATIVE[native.chainId]
  const wrappedNativeField =
    wrappedNative && currencies
      ? [Field.CURRENCY_A, Field.CURRENCY_B].find((field) =>
          wrappedNative.isSame(currencies[field]),
        )
      : undefined
  const nativeField = payWithNative ? wrappedNativeField : undefined

  const formattedAmounts = {
    [independentField]: typedValue,
    [dependentField]: parsedAmounts?.[dependentField].toSignificant(6) ?? '',
  }

  const amounts = useMemo(() => {
    if (!parsedAmounts) return [undefined, undefined]
    return [Field.CURRENCY_A, Field.CURRENCY_B].map((field) => {
      const amount = parsedAmounts[field]
      return field === nativeField && native
        ? new Amount(native, amount.amount)
        : amount
    })
  }, [native, nativeField, parsedAmounts])
  const nativeAmount = amounts.find(
    (amount) => amount?.currency.type === 'native',
  )
  const {
    write: wrapNative,
    isPending: isWrapping,
    isSimulationError,
    retrySimulation,
  } = useWrapNative({
    amount: nativeAmount,
    enabled: Boolean(
      nativeAmount?.gt(0n) &&
        address &&
        chainId === vault.chainId &&
        !vault.isDeprecated,
    ),
    onConfirmed: () => setPayWithNative(false),
  })

  const wrapButton = (
    <Button
      fullWidth
      size="xl"
      disabled={isWrapping || (!wrapNative && !isSimulationError)}
      loading={isWrapping}
      onClick={isSimulationError ? () => retrySimulation() : wrapNative}
      testId="wrap-steer-deposit-native"
    >
      {isWrapping
        ? `Wrapping ${native?.symbol}`
        : isSimulationError
          ? 'Retry preparing wrap'
          : `Wrap ${native?.symbol}`}
    </Button>
  )

  const inputClassName = classNames(
    'border border-accent p-4 rounded-2xl',
    layout === 'dialog' ? 'bg-secondary' : 'bg-muted',
  )

  function handleDepositConfirmed(): void {
    if (formRef.current) onConfirmed?.()
  }

  return (
    <CheckerProvider>
      <div
        ref={formRef}
        className={classNames(
          isLoading ? 'opacity-40 pointer-events-none' : '',
          'flex flex-col gap-4',
        )}
      >
        {wrappedNativeField && (
          <div className="flex flex-col gap-1">
            <label
              htmlFor={nativeSwitchId}
              className="flex items-center justify-between gap-2 text-sm"
            >
              Use {native?.symbol}
              <Switch
                id={nativeSwitchId}
                checked={payWithNative}
                onCheckedChange={setPayWithNative}
                disabled={isWrapping || vault.isDeprecated}
              />
            </label>
            {payWithNative && (
              <p className="text-sm text-muted-foreground">
                Wrap {native?.symbol} to {wrappedNative?.symbol} before
                depositing.
              </p>
            )}
          </div>
        )}
        <div className="relative">
          <Web3Input.Currency
            id="add-liquidity-token0"
            type="INPUT"
            className={inputClassName}
            chainId={vault.chainId}
            value={formattedAmounts[Field.CURRENCY_A]}
            onChange={onFieldAInput}
            currency={
              nativeField === Field.CURRENCY_A ? native : currencies?.CURRENCY_A
            }
            loading={isLoading}
            disabled={isWrapping}
            disableMaxButton={isWrapping}
          />
        </div>
        {layout === 'default' && (
          <div className="flex items-center justify-center mt-[-24px] mb-[-24px] z-10">
            <div className="p-1 bg-secondary border border-accent rounded-full">
              <PlusIcon
                width={16}
                height={16}
                className="text-muted-foreground"
              />
            </div>
          </div>
        )}
        <div className="relative">
          <Web3Input.Currency
            id="add-liquidity-token1"
            type="INPUT"
            className={inputClassName}
            chainId={vault.chainId}
            value={formattedAmounts[Field.CURRENCY_B]}
            onChange={onFieldBInput}
            currency={
              nativeField === Field.CURRENCY_B ? native : currencies?.CURRENCY_B
            }
            loading={isLoading}
            disabled={isWrapping}
            disableMaxButton={isWrapping}
          />
        </div>

        {renderSummary?.(amounts)}

        {isMounted ? (
          <StockTokenRegion
            token0={currencies?.CURRENCY_A}
            token1={currencies?.CURRENCY_B}
          >
            <Guard
              guardWhen={vault.isDeprecated}
              guardText="Vault is deprecated"
            >
              <Connect
                namespace={layout === 'dialog' ? 'evm' : undefined}
                testId="connect"
                fullWidth
              >
                <Network
                  testId="switch-network"
                  fullWidth
                  chainId={vault.chainId}
                >
                  {isWrapping ? (
                    wrapButton
                  ) : (
                    <Amounts
                      testId="check-amounts"
                      fullWidth
                      chainId={vault.chainId}
                      amounts={amounts}
                    >
                      {nativeAmount ? (
                        wrapButton
                      ) : (
                        <ApproveERC20
                          fullWidth
                          id="approve-erc20-0"
                          amount={parsedAmounts?.[Field.CURRENCY_A]}
                          contract={STEER_PERIPHERY_ADDRESS[vault.chainId]}
                        >
                          <ApproveERC20
                            fullWidth
                            id="approve-erc20-1"
                            amount={parsedAmounts?.[Field.CURRENCY_B]}
                            contract={STEER_PERIPHERY_ADDRESS[vault.chainId]}
                          >
                            <Success tag={APPROVE_TAG_ADD_STEER}>
                              <SteerPositionAddReviewModal
                                vault={vault}
                                onSuccess={() => {
                                  if (onConfirmed) return
                                  onFieldAInput('')
                                  onFieldBInput('')
                                }}
                                onConfirmed={handleDepositConfirmed}
                                // successLink={successLink}
                              >
                                <DialogTrigger asChild>
                                  <Button
                                    fullWidth
                                    size="xl"
                                    testId="add-steer-liquidity-preview"
                                  >
                                    Preview
                                  </Button>
                                </DialogTrigger>
                              </SteerPositionAddReviewModal>
                            </Success>
                          </ApproveERC20>
                        </ApproveERC20>
                      )}
                    </Amounts>
                  )}
                </Network>
              </Connect>
            </Guard>
          </StockTokenRegion>
        ) : (
          <Button fullWidth size="xl">
            Connect
          </Button>
        )}
      </div>
    </CheckerProvider>
  )
}
