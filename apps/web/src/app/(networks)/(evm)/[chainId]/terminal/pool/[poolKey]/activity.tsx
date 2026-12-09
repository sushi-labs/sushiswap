'use client'
import { Card, Tabs, TabsContent, TabsList, TabsTrigger } from '@sushiswap/ui'
import { formatCount } from '../../_lib/format'
import { LiveIndicator } from '../../_ui/live-indicator'
import { terminalTabList, terminalTabTrigger } from '../../_ui/terminal-styles'
import { HolderTable } from './holders/holder-table'
import { usePoolTrades } from './pool-data-provider'
import { LiveTrades } from './trades/live-trades'

const activityPanel =
  'col-start-1 row-start-1 min-w-0 !mt-0 data-[state=inactive]:invisible'

export function Activity() {
  const { snapshot, live } = usePoolTrades()

  return (
    <Card className="overflow-hidden">
      <Tabs defaultValue="trades">
        <div className="flex items-center justify-between gap-3 border-b border-accent px-4 pt-2">
          <TabsList variant="underline" className={terminalTabList}>
            {(['Trades', 'Holders'] as const).map((label) => (
              <TabsTrigger
                key={label}
                value={label.toLowerCase()}
                variant="underline"
                className={terminalTabTrigger}
              >
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
          <span className="flex items-center gap-3 pb-1 text-xs text-muted-foreground">
            {formatCount(snapshot.totalCount)} trades
            <LiveIndicator live={live} />
          </span>
        </div>
        {/* Keep both panels measured so switching tabs cannot shorten the page. */}
        <div className="grid grid-cols-1">
          <TabsContent value="trades" forceMount className={activityPanel}>
            <LiveTrades />
          </TabsContent>
          <TabsContent value="holders" forceMount className={activityPanel}>
            <HolderTable />
          </TabsContent>
        </div>
      </Tabs>
    </Card>
  )
}
