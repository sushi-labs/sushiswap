import { Card, classNames, LinkInternal } from '@sushiswap/ui'
import { ArrowUpRight } from 'lucide-react'
import type { ReactElement } from 'react'

interface Resource {
  title: string
  href: string
  description: string
  newTab?: boolean
}

export function ResourceCards({
  resources,
  compact = false,
}: {
  resources: readonly Resource[]
  compact?: boolean
}): ReactElement {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
      {resources.map(({ title, href, description, newTab }) => (
        <li key={title}>
          <LinkInternal
            href={href}
            target={newTab ? '_blank' : undefined}
            rel={newTab ? 'noopener noreferrer' : undefined}
            className="group block h-full rounded-[20px]"
          >
            <Card
              className={classNames(
                'h-full !rounded-[20px] transition-colors group-hover:bg-muted',
                compact ? 'p-6' : 'min-h-[120px] p-5 lg:min-h-[140px] lg:p-6',
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <h3
                  className={classNames(
                    'text-lg group-hover:underline',
                    compact ? 'font-medium leading-[22px]' : 'font-semibold',
                  )}
                >
                  {title}
                </h3>
                <ArrowUpRight
                  aria-hidden="true"
                  className="mt-1 size-4 shrink-0 text-muted-foreground group-hover:text-primary"
                />
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            </Card>
          </LinkInternal>
        </li>
      ))}
    </ul>
  )
}
