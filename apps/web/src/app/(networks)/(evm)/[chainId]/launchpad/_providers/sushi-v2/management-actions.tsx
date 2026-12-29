import {
  BanknotesIcon,
  FireIcon,
  UserCircleIcon,
} from '@heroicons/react/24/outline'
import { Button, classNames, Message, TextField } from '@sushiswap/ui'
import { Checker } from 'src/lib/wagmi/systems/checker'
import type { EvmAddress } from 'sushi/evm'
import { isAddressEqual } from 'viem'
import { shortenAddress } from '../../_lib/format'
import { LaunchpadCard } from '../../_ui/_common/launchpad-card'
import type { ManagedSushiV2LaunchpadToken } from '../provider-types'
import {
  getSushiV2FeeDispositionTransitions,
  SUSHI_V2_FEE_DISPOSITION_DESCRIPTIONS,
  SUSHI_V2_FEE_DISPOSITION_LABELS,
  SUSHI_V2_FEE_DISPOSITION_ORDER,
  type SushiV2FeeDisposition,
} from './contract'

export function SushiV2ManagementActions({
  token,
  supportsHolderRewards,
  connectedAddress,
  isLaunchpadOwner,
  newCreator,
  newFeeReceiver,
  isUpdating,
  error,
  onNewCreatorChange,
  onNewFeeReceiverChange,
  onTransferCreator,
  onSetFeeReceiver,
  onSetFeeDisposition,
}: {
  token: ManagedSushiV2LaunchpadToken
  supportsHolderRewards: boolean
  connectedAddress: EvmAddress | undefined
  isLaunchpadOwner: boolean
  newCreator: string
  newFeeReceiver: string
  isUpdating: boolean
  error: string | null
  onNewCreatorChange: (address: string) => void
  onNewFeeReceiverChange: (address: string) => void
  onTransferCreator: () => void
  onSetFeeReceiver: () => void
  onSetFeeDisposition: (next: SushiV2FeeDisposition) => void
}) {
  const isCurrentCreator = Boolean(
    connectedAddress && isAddressEqual(connectedAddress, token.creator),
  )
  const canTransferCreator = isCurrentCreator || isLaunchpadOwner
  const availableTransitions = getSushiV2FeeDispositionTransitions(
    token.feeDisposition,
    supportsHolderRewards,
  )
  const isFinalDisposition = availableTransitions.length === 0

  return (
    <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
      <LaunchpadCard className="p-5 sm:p-7" fullWidth>
        <div className="flex items-center gap-2">
          <UserCircleIcon className="h-5 w-5 text-pink" />
          <h2 className="font-semibold text-primary">Transfer creator</h2>
        </div>
        <p className="mt-3 text-xs leading-5 text-muted-foreground">
          The current creator or launchpad owner may transfer creator authority.
          The launch creator remains recorded permanently.
        </p>
        <TextField
          type="text"
          value={newCreator}
          onChange={(event) => onNewCreatorChange(event.target.value)}
          placeholder="0x…"
          className="mt-5 !bg-muted !text-primary"
        />
        <Button
          fullWidth
          className="mt-3"
          variant="default"
          disabled={isUpdating || !canTransferCreator}
          onClick={onTransferCreator}
        >
          Transfer creator
        </Button>
      </LaunchpadCard>

      <LaunchpadCard className="p-5 sm:p-7" fullWidth>
        <div className="flex items-center gap-2">
          <BanknotesIcon className="h-5 w-5 text-pink" />
          <h2 className="font-semibold text-primary">Transfer fee recipient</h2>
        </div>
        <p className="mt-3 text-xs leading-5 text-muted-foreground">
          The launchpad owner may change where the non-Sushi trading-fee share
          is sent.
        </p>
        <p className="mt-3 break-all font-mono text-xs text-muted-foreground">
          Current recipient: {token.feeReceiver}
        </p>
        <TextField
          type="text"
          value={newFeeReceiver}
          onChange={(event) => onNewFeeReceiverChange(event.target.value)}
          placeholder="0x…"
          className="mt-5 !bg-muted !text-primary"
        />
        <Button
          fullWidth
          className="mt-3"
          variant="default"
          disabled={isUpdating || !isLaunchpadOwner}
          onClick={onSetFeeReceiver}
        >
          Transfer fee recipient
        </Button>
      </LaunchpadCard>

      <LaunchpadCard className="p-5 sm:p-7" fullWidth>
        <div className="flex items-center gap-2">
          <FireIcon className="h-5 w-5 text-pink" />
          <h2 className="font-semibold text-primary">Fee disposition</h2>
        </div>
        <p className="mt-3 text-xs leading-5 text-muted-foreground">
          Where the non-Sushi share of trading fees goes. Changes are
          irreversible. Buyback &amp; burn and holder rewards are permanent
          choices.
        </p>
        <div className="mt-5 space-y-2">
          {SUSHI_V2_FEE_DISPOSITION_ORDER.filter(
            (disposition) =>
              disposition !== 'DISTRIBUTE_TO_HOLDERS' ||
              supportsHolderRewards ||
              disposition === token.feeDisposition,
          ).map((disposition) => {
            const isCurrent = disposition === token.feeDisposition
            const isUnavailable =
              !isCurrent && !availableTransitions.includes(disposition)

            return (
              <div
                key={disposition}
                className={classNames(
                  'rounded-xl border p-3 transition',
                  isCurrent
                    ? 'border-pink/40 bg-pink/[0.06]'
                    : 'border-accent bg-background',
                  isUnavailable ? 'opacity-40' : '',
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <span
                    className={classNames(
                      'text-sm font-medium',
                      isCurrent ? 'text-primary' : 'text-muted-foreground',
                    )}
                  >
                    {SUSHI_V2_FEE_DISPOSITION_LABELS[disposition]}
                  </span>
                  {isCurrent ? (
                    <span className="rounded-full bg-pink/[0.15] px-2 py-0.5 text-[11px] font-medium text-pink">
                      Current
                    </span>
                  ) : isUnavailable ? (
                    <span className="text-[11px] text-muted-foreground">
                      Unavailable
                    </span>
                  ) : (
                    <Checker.Network
                      chainId={token.chainId}
                      size="xs"
                      variant="secondary"
                      hideChainName
                      disabled={isUpdating || !isCurrentCreator}
                    >
                      <Button
                        size="xs"
                        variant="secondary"
                        disabled={isUpdating || !isCurrentCreator}
                        onClick={() => onSetFeeDisposition(disposition)}
                      >
                        Switch
                      </Button>
                    </Checker.Network>
                  )}
                </div>
                <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                  {SUSHI_V2_FEE_DISPOSITION_DESCRIPTIONS[disposition]}
                </p>
              </div>
            )
          })}
        </div>
        <p className="mt-4 text-xs leading-5 text-muted-foreground">
          {isFinalDisposition
            ? `${SUSHI_V2_FEE_DISPOSITION_LABELS[token.feeDisposition]} is permanent. Fee disposition can no longer change for this launch.`
            : isCurrentCreator
              ? 'Switching is irreversible and applies to every distribution afterwards.'
              : `Only the current creator (${shortenAddress(token.creator, 4)}) can switch modes.`}
        </p>
      </LaunchpadCard>
      {error ? (
        <Message variant="destructive" className="lg:col-span-2">
          {error}
        </Message>
      ) : null}
    </div>
  )
}
