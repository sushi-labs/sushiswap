import { ArrowLeftIcon } from '@heroicons/react/20/solid'
import { useLocalStorage } from '@sushiswap/hooks'
import { IconButton, Switch, ThemeToggle } from '@sushiswap/ui'
import { DefaultSidebarView, useSidebar } from 'src/app/(networks)/_ui/sidebar'

export const SidebarSettingsView = () => {
  const { setView } = useSidebar()
  const [showTestnets, setShowTestnets] = useLocalStorage('showTestnets', false)

  return (
    <div className="flex flex-col gap-6 bg-background px-6 pt-4 pb-6">
      <div className="grid shrink-0 grid-cols-[32px_1fr_32px] items-center">
        <div className="flex justify-start">
          <IconButton
            size="sm"
            variant="ghost"
            className="!h-8 !w-8 !min-h-8 !min-w-8 focus-visible:ring-pink"
            onClick={() => setView(DefaultSidebarView)}
            icon={ArrowLeftIcon}
            name="Back"
          />
        </div>
        <span className="text-lg leading-7 font-medium text-left ml-2">
          Settings
        </span>
        <div />
      </div>
      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-medium text-muted-foreground">
          Preferences
        </h3>
        <div className="divide-y divide-accent">
          <div className="flex flex-wrap items-center justify-between gap-3 py-4">
            <span className="text-base font-medium">Theme</span>
            <ThemeToggle toggleType="row" />
          </div>
          <div className="flex items-center justify-between gap-4 py-4">
            <span className="text-base font-medium">Show testnets</span>
            <Switch
              checked={showTestnets}
              onCheckedChange={setShowTestnets}
              aria-label="Show testnets"
            />
          </div>
        </div>
      </section>
    </div>
  )
}
