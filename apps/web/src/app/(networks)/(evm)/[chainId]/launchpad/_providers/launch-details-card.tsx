import type { DetailListItem } from '../_ui/_common/detail-list'
import { DetailList } from '../_ui/_common/detail-list'
import { LaunchpadCard } from '../_ui/_common/launchpad-card'

export interface LaunchDetailSection {
  title?: string
  items: readonly DetailListItem[]
  note?: string
}

export function LaunchDetailsCard({
  title = 'Launch details',
  sections,
  showItemDividers = true,
}: {
  title?: string
  sections: readonly LaunchDetailSection[]
  showItemDividers?: boolean
}) {
  return (
    <LaunchpadCard className="p-4" fullWidth>
      <h2 className="font-semibold text-primary">{title}</h2>
      <div className="mt-3 divide-y divide-accent">
        {sections.map((section, index) => (
          <section
            key={section.title ?? index}
            className="pb-2 pt-4 first:pt-0 last:pb-0"
          >
            {section.title ? (
              <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                {section.title}
              </h3>
            ) : null}
            <DetailList
              variant="compact"
              className={showItemDividers ? undefined : 'divide-y-0'}
              valueClassName="max-w-[68%]"
              items={section.items}
            />
            {section.note ? (
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                {section.note}
              </p>
            ) : null}
          </section>
        ))}
      </div>
    </LaunchpadCard>
  )
}
