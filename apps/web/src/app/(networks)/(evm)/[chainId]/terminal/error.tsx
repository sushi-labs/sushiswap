'use client'
import { Button, Card } from '@sushiswap/ui'

export default function TerminalError({ reset }: { reset: () => void }) {
  return (
    <Card
      role="alert"
      className="flex flex-col items-center gap-3 p-8 text-center"
    >
      <h2 className="font-medium">Unable to load terminal data</h2>
      <p className="text-sm text-muted-foreground">
        The data service did not respond. Try again in a moment.
      </p>
      <Button size="sm" variant="secondary" onClick={reset}>
        Try again
      </Button>
    </Card>
  )
}
