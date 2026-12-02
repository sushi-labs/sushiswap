'use client'

import 'react-toastify/dist/ReactToastify.css'

import { XMarkIcon } from '@heroicons/react/20/solid'
import { classNames } from '@sushiswap/ui'
import {
  type CloseButtonProps,
  Slide,
  ToastContainer as ToastifyContainer,
} from 'react-toastify'
import { TOAST_OPTIONS } from './toast'

interface ToastContainerProps {
  className?: string
  stacked?: boolean
}

function DismissButton({ closeToast }: CloseButtonProps) {
  return (
    <button
      type="button"
      aria-label="Dismiss notification"
      className={classNames(
        'absolute right-2 top-2 rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink',
        'group-has-[[data-toast-variant=perps]]:text-perps-muted-70 group-has-[[data-toast-variant=perps]]:hover:bg-white/[0.07] group-has-[[data-toast-variant=perps]]:hover:text-perps-muted',
      )}
      onClick={() => closeToast(true)}
    >
      <XMarkIcon aria-hidden="true" className="size-4" />
    </button>
  )
}

export function ToastContainer({
  className,
  stacked = false,
}: ToastContainerProps) {
  return (
    <ToastifyContainer
      {...TOAST_OPTIONS}
      stacked={stacked}
      // The native stack puts the last toast in front.
      newestOnTop={!stacked}
      closeButton={DismissButton}
      transition={Slide}
      className={classNames(
        '!w-[min(22rem,calc(100%-2rem))] [--toastify-toast-padding:0] [--toastify-toast-min-height:0px] [--toastify-font-family:var(--font-sans)]',
        'max-md:[--toastify-toast-top:max(4rem,env(safe-area-inset-top))] max-[480px]:!left-auto max-[480px]:!top-[var(--toastify-toast-top)]',
        className,
      )}
      toastClassName={classNames(
        'group !w-full !flex-col !items-stretch !rounded-2xl border border-accent !bg-secondary !text-primary',
        'has-[[data-toast-variant=perps]]:border-white/[0.07] has-[[data-toast-variant=perps]]:!bg-perps-background has-[[data-toast-variant=perps]]:!text-perps-muted',
        '[&.Toastify--animate]:![animation-duration:200ms] motion-reduce:[&.Toastify--animate]:![animation-duration:1ms]',
      )}
    />
  )
}
