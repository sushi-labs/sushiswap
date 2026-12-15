'use client'

import { Button } from '@sushiswap/ui'
import { StatusIcon } from '@sushiswap/ui/icons/status-icon'
import { useMutation } from '@tanstack/react-query'
import { resendCodeAction } from './resend-code-action'

export function ResendCodeButton() {
  const { mutate, status } = useMutation({
    mutationKey: ['resend-code'],
    mutationFn: async () => {
      const result = await resendCodeAction()

      if ('error' in result) {
        throw new Error(result.error)
      }
    },
  })

  return (
    <Button
      onClick={() => mutate()}
      fullWidth
      type="button"
      variant="secondary"
      disabled={status === 'pending' || status === 'success'}
      className="space-x-1 flex items-center"
    >
      <span>Resend Code</span>
      {status !== 'idle' && <StatusIcon status={status} className="size-4" />}
    </Button>
  )
}
