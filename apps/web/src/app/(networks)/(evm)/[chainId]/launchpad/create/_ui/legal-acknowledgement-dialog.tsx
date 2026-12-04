import {
  Button,
  Checkbox,
  PerpsDialog,
  PerpsDialogContent,
  PerpsDialogDescription,
  PerpsDialogHeader,
  PerpsDialogInnerContent,
  PerpsDialogTitle,
} from '@sushiswap/ui'

export function LegalAcknowledgementDialog({
  open,
  accepted,
  onOpenChange,
  onAcceptedChange,
  onSubmit,
}: {
  open: boolean
  accepted: boolean
  onOpenChange: (open: boolean) => void
  onAcceptedChange: (accepted: boolean) => void
  onSubmit: () => void
}) {
  return (
    <PerpsDialog open={open} onOpenChange={onOpenChange}>
      <PerpsDialogContent
        className="!bg-background !text-primary [&>button]:!bg-none [&>button]:!text-muted-foreground [&>button]:!shadow-none [&>button:hover]:!bg-muted"
        wrapperClassName="!from-secondary !to-background !shadow-none ring-1 ring-inset ring-accent"
      >
        <PerpsDialogHeader className="[&>div]:!border-accent [&_circle]:!fill-muted [&_path]:!fill-muted-foreground [&_[style*='radial-gradient']]:!bg-[radial-gradient(circle,var(--muted),transparent)]">
          <PerpsDialogTitle>Legal Acknowledgment</PerpsDialogTitle>
          <PerpsDialogDescription className="sr-only">
            Review and accept the token creation terms.
          </PerpsDialogDescription>
        </PerpsDialogHeader>
        <PerpsDialogInnerContent>
          <div className="space-y-5 text-sm leading-6 text-muted-foreground">
            <div className="space-y-3">
              <p className="font-medium text-primary">I accept that:</p>
              <ul className="list-disc space-y-3 pl-5">
                <li>The token is not being offered as an investment.</li>
                <li>
                  The token does not represent equity, debt, profit-sharing, or
                  other ownership rights.
                </li>
                <li>
                  The creator is responsible for compliance with all applicable
                  laws and regulations, including securities laws.
                </li>
                <li>
                  The creator will not market the token using promises of
                  appreciation or investment returns.
                </li>
              </ul>
            </div>

            <label
              htmlFor="launch-legal-acceptance"
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-accent bg-muted p-4 text-primary"
            >
              <Checkbox
                id="launch-legal-acceptance"
                checked={accepted}
                onCheckedChange={(checked) =>
                  onAcceptedChange(checked === true)
                }
                className='mt-0.5 !rounded-md !border-muted-foreground data-[state="checked"]:!border-pink data-[state="checked"]:!bg-pink data-[state="checked"]:!text-white'
              />
              <span>I have read and accept the statements above.</span>
            </label>

            <Button
              type="button"
              fullWidth
              size="xl"
              variant="default"
              disabled={!accepted}
              onClick={onSubmit}
            >
              Agree &amp; Create token
            </Button>
          </div>
        </PerpsDialogInnerContent>
      </PerpsDialogContent>
    </PerpsDialog>
  )
}
