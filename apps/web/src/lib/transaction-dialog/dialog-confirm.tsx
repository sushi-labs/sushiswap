'use client'

import {
  Button,
  classNames,
  Dialog,
  DialogClose,
  DialogContent,
  type DialogContentProps,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Dots,
  LinkInternal,
} from '@sushiswap/ui'
import { StatusIcon } from '@sushiswap/ui/icons/status-icon'
import { type ReactElement, type ReactNode, useMemo } from 'react'
import { type ChainId, getChainById, type TxHashFor } from 'sushi'

import { DialogType, useDialog } from './dialog-provider'

interface DialogConfirmProps<TChainId extends ChainId>
  extends DialogContentProps {
  chainId: TChainId
  testId: string
  successMessage: ReactNode
  buttonLink?: string
  buttonText?: string
  txHash: TxHashFor<TChainId> | undefined
  status: 'pending' | 'success' | 'error'
  successTitle?: ReactNode
}

export function DialogConfirm<TChainId extends ChainId>({
  chainId,
  testId,
  successMessage,
  buttonText = 'Close',
  buttonLink,
  status,
  txHash,
  variant,
  successTitle = 'Success',
  ...contentProps
}: DialogConfirmProps<TChainId>): ReactElement {
  const { open, setOpen } = useDialog(DialogType.Confirm)
  const txHashUrl = useMemo(() => {
    if (!txHash) return ''
    return getChainById(chainId).getTransactionUrl(txHash)
  }, [chainId, txHash])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        variant={variant}
        {...contentProps}
        className={classNames(
          variant === 'perps' && 'max-w-md',
          contentProps.className,
        )}
      >
        <DialogHeader>
          <DialogTitle
            className={classNames(
              variant === 'perps' && '!text-perps-muted',
              'flex items-center gap-2 md:!text-2xl !text-left',
            )}
          >
            <StatusIcon
              status={status}
              variant={variant === 'perps' ? 'perps' : 'default'}
              className="size-[42px]"
            />
            {status === 'pending' ? (
              <Dots>Confirming</Dots>
            ) : (
              <span>
                {status === 'success' ? successTitle : 'Something went wrong'}
              </span>
            )}
          </DialogTitle>
          <DialogDescription
            className={classNames(
              'font-medium',
              variant === 'perps' && '!text-perps-muted-50',
            )}
            aria-describedby="dialog-description"
          />
          <div className="py-6 flex justify-center">
            {status === 'pending' ? (
              <p>
                Waiting for your{' '}
                {txHashUrl ? (
                  <a
                    target="_blank"
                    href={txHashUrl}
                    className="cursor-pointer text-pink hover:underline"
                    rel="noreferrer"
                  >
                    transaction
                  </a>
                ) : (
                  'transaction'
                )}{' '}
                to be confirmed on {getChainById(chainId).name}.
              </p>
            ) : status === 'success' ? (
              <>{successMessage}</>
            ) : (
              <a
                target="_blank"
                href={txHashUrl}
                className="cursor-pointer text-pink hover:underline"
                rel="noreferrer"
              >
                Something went wrong confirming the transaction.
              </a>
            )}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button
                testId={testId}
                asChild={!!buttonLink}
                fullWidth
                size="xl"
                variant={variant === 'perps' ? 'perps-default' : undefined}
              >
                {buttonLink ? (
                  <LinkInternal href={buttonLink}>{buttonText}</LinkInternal>
                ) : (
                  <>{buttonText}</>
                )}
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  )
}
DialogConfirm.displayName = 'DialogConfirm'
