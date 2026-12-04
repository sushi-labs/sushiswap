'use client'
import { ArrowsUpDownIcon } from '@heroicons/react/24/outline'
import {
  Button,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@sushiswap/ui'
import { useCallback, useState } from 'react'
import {
  DepositDialog,
  EvmCoreTransferDialog,
  PerpSpotTransferDialog,
  SendDialog,
  useUserSettingsState,
  WithdrawDialog,
} from '~evm/perps/_ui/account-management'
import { SubAccountTransferDialog } from '~evm/perps/_ui/account-management/sub-account-transfer-dialog'
import { SwapStablesDialog } from '~evm/perps/_ui/account-management/swap-stables-dialog'
import { useActiveAccountState } from '~evm/perps/active-account-provider'

type DialogAction =
  | 'send'
  | 'perp-spot-transfer'
  | 'evm-core-transfer'
  | 'withdraw'
  | 'deposit'
  | 'swap-stables'

export const DialogRow = () => {
  const {
    state: { activeAccount },
  } = useActiveAccountState()
  const [activeModal, setActiveModal] = useState<ActiveModalState>({
    open: false,
    action: null,
  })

  const openModal = useCallback((action: DialogAction) => {
    setActiveModal({
      open: true,
      action,
    })
  }, [])

  const closeModal = useCallback(() => {
    setActiveModal({
      open: false,
      action: null,
    })
  }, [])
  const {
    state: { isUnifiedAccountModeEnabled },
  } = useUserSettingsState()

  if (activeAccount?.type === 'vault') {
    return null
  }

  if (activeAccount?.type === 'sub') {
    return (
      <div className="flex items-center gap-2 flex-wrap">
        <SubAccountTransferDialog
          key={`${activeAccount.walletAddress}:${activeAccount.address}`}
          masterAddress={activeAccount.walletAddress}
          subAccount={{
            subAccountUser: activeAccount.address,
            name: activeAccount.name,
          }}
          trigger={
            <Button appearance="perps" variant="perps-secondary">
              Sub-Account Transfer
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <Button
        appearance="perps"
        variant="perps-secondary"
        onClick={() => openModal('swap-stables')}
      >
        Swap Stablecoins
      </Button>
      {isUnifiedAccountModeEnabled ? (
        <HoverCard openDelay={0} closeDelay={0}>
          <HoverCardTrigger
            asChild
            tabIndex={0}
            className="opacity-50 cursor-not-allowed"
          >
            <Button appearance="perps" variant="perps-secondary">
              Perps
              <ArrowsUpDownIcon className="w-3 h-3 rotate-90" /> Spot
            </Button>
          </HoverCardTrigger>
          <HoverCardContent
            forceMount
            side="top"
            className="!px-3 !bg-black/10 !py-2 max-w-[320px] whitespace-normal text-left text-xs"
          >
            <p>
              When unified account is enabled, trading is from a single unified
              account.
            </p>
          </HoverCardContent>
        </HoverCard>
      ) : (
        <Button
          appearance="perps"
          variant="perps-secondary"
          onClick={() => openModal('perp-spot-transfer')}
        >
          Perps
          <ArrowsUpDownIcon className="w-3 h-3 rotate-90" /> Spot
        </Button>
      )}

      <Button
        appearance="perps"
        variant="perps-secondary"
        onClick={() => openModal('evm-core-transfer')}
      >
        EVM
        <ArrowsUpDownIcon className="w-3 h-3 rotate-90" /> Core
      </Button>

      <Button
        appearance="perps"
        variant="perps-secondary"
        onClick={() => openModal('send')}
      >
        Send
      </Button>
      <Button
        appearance="perps"
        variant="perps-secondary"
        onClick={() => openModal('withdraw')}
      >
        Withdraw
      </Button>
      <Button
        appearance="perps"
        variant="sushi-gradient"
        onClick={() => openModal('deposit')}
      >
        Deposit
      </Button>
      <SharedPositionModal activeModal={activeModal} onClose={closeModal} />
    </div>
  )
}

type ActiveModalState = {
  open: boolean
  action: DialogAction | null
}

const SharedPositionModal = ({
  activeModal,
  onClose,
}: {
  activeModal: ActiveModalState
  onClose: () => void
}) => {
  const { open, action } = activeModal

  if (!open || !action) return null

  switch (action) {
    case 'deposit':
      return (
        <DepositDialog
          isOpen={open}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) onClose()
          }}
          trigger={<div className="hidden" />}
        />
      )
    case 'withdraw':
      return (
        <WithdrawDialog
          isOpen={open}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) onClose()
          }}
          trigger={<div className="hidden" />}
        />
      )
    case 'send':
      return (
        <SendDialog
          isOpen={open}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) onClose()
          }}
          trigger={<div className="hidden" />}
        />
      )
    case 'perp-spot-transfer':
      return (
        <PerpSpotTransferDialog
          isOpen={open}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) onClose()
          }}
          trigger={<div className="hidden" />}
          defaultDex=""
        />
      )
    case 'evm-core-transfer':
      return (
        <EvmCoreTransferDialog
          isOpen={open}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) onClose()
          }}
          trigger={<div className="hidden" />}
        />
      )
    case 'swap-stables':
      return (
        <SwapStablesDialog
          isOpen={open}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) onClose()
          }}
          trigger={<div className="hidden" />}
        />
      )

    default:
      return null
  }
}
