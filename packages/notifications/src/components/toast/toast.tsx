import { nanoid } from 'nanoid'
import { type Id, type ToastOptions, toast } from 'react-toastify'
import { getChainById } from 'sushi'

import { addNotification } from '../../functions/add-notification'
import type {
  NotificationVariant,
  PromiseNotification,
  ResolvedNotification,
} from '../../types'
import { ToastContent, type ToastStatus } from './toast-content'

export const TOAST_OPTIONS: ToastOptions = {
  position: 'top-right',
  autoClose: 1500,
  hideProgressBar: true,
  closeOnClick: false,
  pauseOnHover: true,
  draggable: false,
  icon: false,
}

function showTransactionToast(
  props: ResolvedNotification,
  status: ToastStatus,
  toastId?: Id,
): Id {
  const { autoClose, chainId, href, summary, txHash, variant } = props
  const transactionUrl =
    href ||
    (txHash
      ? getChainById(chainId).getTransactionUrl(txHash as `0x${string}`)
      : undefined)

  return toast(
    <ToastContent
      href={transactionUrl}
      summary={summary}
      status={status}
      variant={variant}
    />,
    {
      ...TOAST_OPTIONS,
      autoClose: autoClose ?? TOAST_OPTIONS.autoClose,
      toastId,
    },
  )
}

export function createToast(props: PromiseNotification) {
  const pendingToastId = showTransactionToast(
    { ...props, summary: props.summary.pending },
    'pending',
    props.txHash,
  )

  void props.promise.then(
    () => {
      toast.dismiss(pendingToastId)
      showTransactionToast(
        { ...props, summary: props.summary.completed },
        'success',
        `completed:${pendingToastId}`,
      )
    },
    (error: unknown) => {
      console.error(error)
      toast.dismiss(pendingToastId)
      showTransactionToast(
        { ...props, summary: props.summary.failed },
        'error',
        `failed:${pendingToastId}`,
      )
    },
  )

  return addNotification(props)
}

export function createErrorToast(
  message: string | undefined,
  code: boolean,
  variant?: NotificationVariant,
) {
  if (!message) return

  toast(
    <ToastContent
      summary={message}
      code={code}
      status="error"
      variant={variant}
    />,
    { ...TOAST_OPTIONS, toastId: `failed:${nanoid()}` },
  )
}

export function createSuccessToast(props: ResolvedNotification) {
  showTransactionToast(
    props,
    'success',
    props.txHash ? `completed:${props.txHash}` : undefined,
  )

  return addNotification(props)
}

export function createFailedToast(props: ResolvedNotification) {
  showTransactionToast(
    props,
    'error',
    props.txHash ? `failed:${props.txHash}` : undefined,
  )

  return addNotification(props)
}

export function createInfoToast(props: ResolvedNotification) {
  showTransactionToast(
    props,
    'info',
    props.txHash ? `info:${props.txHash}` : undefined,
  )

  return addNotification(props)
}
