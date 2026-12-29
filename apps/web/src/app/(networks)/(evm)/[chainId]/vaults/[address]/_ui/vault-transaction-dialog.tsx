'use client'

import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@sushiswap/ui'
import type { ReactElement, ReactNode } from 'react'

interface VaultTransactionDialogProps {
  title: string
  description: string
  icon: ReactNode
  trigger: ReactElement
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: ReactNode
}

export function VaultTransactionDialog({
  title,
  description,
  icon,
  trigger,
  open,
  onOpenChange,
  children,
}: VaultTransactionDialogProps): ReactNode {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto !px-4 md:!max-w-xl md:!px-7 scroll">
        <DialogHeader className="!flex-row items-center gap-4 !space-y-0 pr-10">
          <div className="flex size-12 shrink-0 items-center justify-center md:size-14">
            {icon}
          </div>
          <div className="min-w-0">
            <DialogTitle className="!mr-0 break-words leading-tight md:text-xl">
              {title}
            </DialogTitle>
            <DialogDescription className="!mr-0 break-words">
              {description}
            </DialogDescription>
          </div>
        </DialogHeader>
        {children}
        <DialogClose asChild>
          <Button variant="ghost" className="w-full text-muted-foreground">
            Cancel
          </Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  )
}
