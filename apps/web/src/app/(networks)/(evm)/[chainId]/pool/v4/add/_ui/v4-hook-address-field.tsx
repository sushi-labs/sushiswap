'use client'

import { Button, Label, TextField, TextFieldDescription } from '@sushiswap/ui'
import { type ReactElement, useId } from 'react'
import type { V4HookValidation } from 'src/lib/pool/v4/use-v4-hook-validation'

const statusText = {
  none: 'Leave blank for a standard pool.',
  'invalid-address': 'Enter a valid, nonzero contract address.',
  checking: 'Checking the hook on this network…',
  'no-code': 'There is no contract at this address on this network.',
  'invalid-registration':
    'This contract does not report a supported Sushi V4 hook registration.',
  unavailable: 'The network could not complete the hook check.',
  valid:
    'Sushi V4 hook registration found. Hooks can change pool behavior, including deposits and withdrawals.',
} satisfies Record<V4HookValidation['status'], string>

interface V4HookAddressFieldProps {
  address: string
  onAddressChange(address: string): void
  validation: V4HookValidation
  retry(): void
}

export function V4HookAddressField({
  address,
  onAddressChange,
  validation: { status },
  retry,
}: V4HookAddressFieldProps): ReactElement {
  const id = useId()
  const isError =
    status === 'invalid-address' ||
    status === 'no-code' ||
    status === 'invalid-registration'

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>Hook contract address (optional)</Label>
      <TextField
        id={id}
        aria-describedby={`${id}-status`}
        aria-invalid={isError}
        isError={isError}
        type="text"
        variant="outline"
        autoComplete="off"
        spellCheck={false}
        placeholder="0x…"
        value={address}
        onValueChange={onAddressChange}
      />
      <TextFieldDescription id={`${id}-status`} role="status">
        {statusText[status]}
      </TextFieldDescription>
      {status === 'unavailable' && (
        <Button
          className="self-start"
          size="sm"
          variant="secondary"
          type="button"
          onClick={retry}
        >
          Retry hook check
        </Button>
      )}
    </div>
  )
}
