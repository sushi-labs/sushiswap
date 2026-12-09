'use client'

import { Cog6ToothIcon } from '@heroicons/react/24/outline'
import { SlippageToleranceStorageKey, TTLStorageKey } from '@sushiswap/hooks'
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  IconButton,
  SettingsModule,
  SettingsOverlay,
  WidgetAction,
} from '@sushiswap/ui'
import type { ReactElement, ReactNode } from 'react'
import { getDefaultTTL } from 'src/lib/wagmi/hooks/utils/hooks/use-transaction-deadline'
import type { EvmChainId } from 'sushi/evm'

const liquidityActions = {
  add: {
    title: 'Add Liquidity',
    description: 'Provide liquidity to earn fees.',
    buttonVariant: 'default',
    buttonClassName: '!px-8 w-full md:w-fit',
    dialogClassName: 'max-h-[80vh]',
    contentClassName:
      'flex flex-col gap-4 overflow-y-auto max-h-[calc(80vh-176px)] scroll',
    slippageStorageKey: SlippageToleranceStorageKey.AddLiquidity,
    ttlStorageKey: TTLStorageKey.AddLiquidity,
  },
  remove: {
    title: 'Remove Liquidity',
    description: 'Remove liquidity from your position to reclaim your tokens.',
    buttonVariant: 'ghost',
    buttonClassName: 'w-full md:w-fit',
    dialogClassName: 'max-h-[90vh]',
    contentClassName:
      'flex flex-col gap-4 overflow-y-auto max-h-[calc(90vh-176px)] scroll',
    slippageStorageKey: SlippageToleranceStorageKey.RemoveLiquidity,
    ttlStorageKey: TTLStorageKey.RemoveLiquidity,
  },
} as const

interface PositionLiquiditySettingsProps {
  action: keyof typeof liquidityActions
  chainId: EvmChainId
  includeCustomTokens?: boolean
}

export function PositionLiquiditySettings({
  action,
  chainId,
  includeCustomTokens,
  className,
}: PositionLiquiditySettingsProps & { className?: string }): ReactElement {
  const { title, slippageStorageKey, ttlStorageKey } = liquidityActions[action]

  return (
    <SettingsOverlay
      options={{
        slippageTolerance: {
          storageKey: slippageStorageKey,
          title: `${title} Slippage`,
        },
        transactionDeadline: {
          storageKey: ttlStorageKey,
          defaultValue: getDefaultTTL(chainId).toString(),
        },
      }}
      modules={[
        ...(includeCustomTokens ? [SettingsModule.CustomTokens] : []),
        SettingsModule.SlippageTolerance,
        SettingsModule.TransactionDeadline,
      ]}
    >
      <IconButton
        size="sm"
        name="Settings"
        icon={Cog6ToothIcon}
        variant="ghost"
        className={className}
      />
    </SettingsOverlay>
  )
}

interface PositionLiquidityDialogProps extends PositionLiquiditySettingsProps {
  description?: string
  open?: boolean
  onOpenChange?(open: boolean): void
  disabled?: boolean
  children: ReactNode
}

export function PositionLiquidityDialog({
  action,
  chainId,
  includeCustomTokens,
  description,
  open,
  onOpenChange,
  disabled,
  children,
}: PositionLiquidityDialogProps): ReactElement {
  const configuration = liquidityActions[action]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button
          variant={configuration.buttonVariant}
          className={configuration.buttonClassName}
          disabled={disabled}
        >
          {configuration.title}
        </Button>
      </DialogTrigger>
      <DialogContent className={configuration.dialogClassName} hideClose>
        <DialogHeader className="relative">
          <DialogTitle>{configuration.title}</DialogTitle>
          <DialogDescription>
            {description ?? configuration.description}
          </DialogDescription>
          <WidgetAction>
            <PositionLiquiditySettings
              action={action}
              chainId={chainId}
              includeCustomTokens={includeCustomTokens}
              className="absolute -top-8 -right-6"
            />
          </WidgetAction>
        </DialogHeader>
        <div className={configuration.contentClassName}>{children}</div>
      </DialogContent>
    </Dialog>
  )
}
