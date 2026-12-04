'use client'

import {
  Button,
  classNames,
  PerpsDialog,
  PerpsDialogContent,
  PerpsDialogDescription,
  PerpsDialogHeader,
  PerpsDialogInnerContent,
  PerpsDialogTitle,
  PerpsDialogTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@sushiswap/ui'
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  type BalanceItemType,
  currencyFormatter,
  perpsNumberFormatter,
  type SendableAssetType,
  useSendAsset,
  useSendableAssets,
} from 'src/lib/perps'
import { Checker } from 'src/lib/wagmi/systems/checker'
import { useAccount } from 'src/lib/wallet'
import { Amount } from 'sushi'
import { EvmChainId, EvmToken, isEvmAddress } from 'sushi/evm'
import { useWalletClient } from 'wagmi'
import { useActiveAccountState } from '~evm/perps/active-account-provider'
import { ValueInput } from '../_common'
import { PerpsChecker } from '../perps-checker'
import { useUserSettingsState } from './settings-provider'

export const SendDialog = ({
  trigger,
  isOpen,
  onOpenChange,
  balanceItem,
}: {
  trigger?: ReactNode
  isOpen?: boolean
  onOpenChange?: (open: boolean) => void
  balanceItem?: BalanceItemType
}) => {
  const {
    state: { activeAccount },
  } = useActiveAccountState()
  const [dstAddress, setDstAddress] = useState<string>('')
  const [open, setOpen] = useState<boolean>(false)
  const [amount, setAmount] = useState<string>('')
  const [assetToSend, setAssetToSend] = useState<SendableAssetType | null>(null)
  const { data: walletClient } = useWalletClient()
  const address = useAccount('evm')
  const { sendAsset, isPending } = useSendAsset()
  const { data: sendableAssets } = useSendableAssets()
  const isControlled = isOpen !== undefined
  const resolvedOpen = isControlled ? isOpen : open
  const {
    state: { isUnifiedAccountModeEnabled },
  } = useUserSettingsState()
  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (isControlled) {
        onOpenChange?.(nextOpen)
      } else {
        setOpen(nextOpen)
      }
    },
    [isControlled, onOpenChange],
  )

  useEffect(() => {
    if (!assetToSend && sendableAssets.length > 0) {
      if (balanceItem) {
        if (balanceItem.token === null) {
          //usdc perps
          setAssetToSend(sendableAssets[0])
          return
        }
        const matchingAsset = sendableAssets.find(
          (a) => a.tokenId === balanceItem?.token?.tokenId,
        )
        if (matchingAsset) {
          setAssetToSend(matchingAsset)
          return
        }
      }
      setAssetToSend(sendableAssets[0])
      return
    }
  }, [assetToSend, sendableAssets, balanceItem])

  const handleMaxAmount = useCallback(() => {
    if (!assetToSend) return
    setAmount(assetToSend.balance)
  }, [assetToSend])

  const sendTokens = useCallback(() => {
    if (!walletClient || !address || !assetToSend || !amount) return
    sendAsset(
      {
        destination: dstAddress,
        sourceDex: assetToSend?.marketType === 'perp' ? '' : 'spot',
        destinationDex: assetToSend?.marketType === 'perp' ? '' : 'spot',
        token: assetToSend.token,
        amount: amount,
        decimals: assetToSend?.decimals,
      },
      {
        onSuccess: () => {
          setAmount('')
          setDstAddress('')
          handleOpenChange(false)
        },
      },
    )
  }, [
    walletClient,
    address,
    assetToSend,
    amount,
    dstAddress,
    sendAsset,
    handleOpenChange,
  ])

  const insufficientBalance = useMemo(() => {
    if (!address || !assetToSend) return false
    const currency = new EvmToken({
      chainId: EvmChainId.ARBITRUM,
      address: '0x',
      decimals: assetToSend.decimals,
      name: assetToSend.token,
      symbol: assetToSend.token,
    })
    const balance = Amount.tryFromHuman(currency, assetToSend.balance)
    const amountToSend = Amount.tryFromHuman(currency, amount)

    if (!balance || !amountToSend) return false

    return balance.lt(amountToSend)
  }, [address, assetToSend, amount])

  if (activeAccount?.type === 'sub') return null

  return (
    <PerpsDialog
      open={resolvedOpen}
      onOpenChange={(val) => {
        handleOpenChange(val)
      }}
    >
      <PerpsDialogTrigger asChild>
        {trigger ? (
          trigger
        ) : (
          <Button
            appearance="perps"
            className="w-full"
            variant="perps-secondary"
          >
            Send
          </Button>
        )}
      </PerpsDialogTrigger>
      <PerpsDialogContent className="max-w-xl">
        <PerpsDialogHeader>
          <PerpsDialogTitle>Send Tokens</PerpsDialogTitle>
          <PerpsDialogDescription>
            Send tokens to another account on the Hyperliquid L1.
          </PerpsDialogDescription>
        </PerpsDialogHeader>
        <PerpsDialogInnerContent>
          <div className="flex flex-col gap-2">
            <ValueInput
              value={dstAddress}
              onChange={setDstAddress}
              label=""
              placeholder="Destination Address"
              type="text"
              inputClassName="!text-left !text-sm placeholder:text-[#8f9399]"
              className="!px-2 !py-0.5 !text-sm"
            />
            <div className="flex items-center gap-2 ">
              <div className="relative flex w-full">
                <ValueInput
                  value={amount}
                  onChange={setAmount}
                  label=""
                  type="number"
                  placeholder="Amount"
                  inputClassName="!text-left !text-sm placeholder:text-[#8f9399] pr-10"
                  maxDecimals={assetToSend?.decimals ?? 2}
                  className="!px-2 !py-0.5 !text-sm"
                />
                <Button
                  appearance="perps"
                  size="xs"
                  variant={'perps-secondary'}
                  onClick={handleMaxAmount}
                  className={classNames(
                    'text-xs !min-h-[18px] !h-[18px] !px-1 !rounded-md absolute top-1/2 -translate-y-1/2 right-2',
                  )}
                >
                  Max
                </Button>
              </div>
              <Select
                value={assetToSend?.token || ''}
                onValueChange={(value: string) => {
                  const asset =
                    sendableAssets?.find((a) => a.token === value) || null
                  setAssetToSend(asset)
                }}
              >
                <SelectTrigger className="capitalize whitespace-nowrap text-sm !px-2 !h-[41px] !py-0 !pl-4 !gap-1 !border !border-[#FFFFFF1A] bg-transparent">
                  {assetToSend
                    ? `${assetToSend?.symbol}  ${isUnifiedAccountModeEnabled ? '' : assetToSend?.marketType === 'perp' ? '(Perps)' : '(Spot)'} ${Number(assetToSend?.balance) > 0 ? ` - ${perpsNumberFormatter({ value: assetToSend?.balance })}` : ''}`
                    : 'Select Asset'}
                </SelectTrigger>
                <SelectContent className="w-full !bg-black/10">
                  {sendableAssets?.map((i) => (
                    <SelectItem
                      key={i.token}
                      value={i.token}
                      className="capitalize font-medium !text-white gap-4"
                    >
                      {i.symbol}{' '}
                      {isUnifiedAccountModeEnabled
                        ? ''
                        : i.marketType === 'perp'
                          ? '(Perps)'
                          : '(Spot)'}
                      {' - '}
                      {currencyFormatter.format(Number(i.usdcValue))}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="mt-2">
              <PerpsChecker.Legal size="default" variant="perps-tertiary">
                <Checker.Connect
                  appearance="perps"
                  variant="perps-tertiary"
                  size="default"
                  namespace="evm"
                >
                  <Checker.Custom
                    appearance="perps"
                    size="default"
                    showChildren={Boolean(assetToSend)}
                    buttonText={'Select Asset'}
                    onClick={() => {}}
                    disabled={!assetToSend}
                    variant="perps-tertiary"
                  >
                    <Checker.Custom
                      appearance="perps"
                      size="default"
                      showChildren={isEvmAddress(dstAddress)}
                      buttonText={'Enter Address'}
                      onClick={() => {}}
                      disabled={!isEvmAddress(dstAddress)}
                      variant="perps-tertiary"
                    >
                      <Checker.Custom
                        appearance="perps"
                        size="default"
                        showChildren={Number(amount) > 0}
                        buttonText={'Enter Amount'}
                        onClick={() => {}}
                        disabled={Number(amount) <= 0}
                        variant="perps-tertiary"
                      >
                        <Checker.Custom
                          appearance="perps"
                          size="default"
                          showChildren={!insufficientBalance}
                          buttonText={'Insufficient Balance'}
                          onClick={() => {}}
                          disabled={Boolean(insufficientBalance)}
                          variant="perps-tertiary"
                        >
                          <Button
                            appearance="perps"
                            size="default"
                            className="w-full"
                            onClick={sendTokens}
                            loading={isPending}
                            variant="perps-tertiary"
                          >
                            Send
                          </Button>
                        </Checker.Custom>
                      </Checker.Custom>
                    </Checker.Custom>
                  </Checker.Custom>
                </Checker.Connect>
              </PerpsChecker.Legal>
            </div>
          </div>
        </PerpsDialogInnerContent>
      </PerpsDialogContent>
    </PerpsDialog>
  )
}
