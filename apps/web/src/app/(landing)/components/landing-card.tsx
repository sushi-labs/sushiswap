import { Card, classNames, LinkInternal } from '@sushiswap/ui'
import { ArrowUpRight } from 'lucide-react'
import type { ReactElement, ReactNode } from 'react'

interface LandingCardProps {
  href: string
  prefetch?: boolean
  children: ReactNode
  className: string
  small?: boolean
}

export function LandingCard({
  href,
  prefetch,
  children,
  className,
  small,
}: LandingCardProps): ReactElement {
  return (
    <LinkInternal
      href={href}
      prefetch={prefetch}
      className={classNames(
        'group block h-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring',
        small ? 'rounded-[20px]' : 'rounded-3xl',
      )}
    >
      <Card
        variant="outline"
        className={classNames(
          'isolate h-full !rounded-[inherit] bg-gradient-to-b from-secondary to-background dark:from-[#1f1f1f] dark:to-[#161616]',
          'shadow-[inset_0_1px_0_#ffffff12,0_16px_40px_#0000000d] dark:shadow-[inset_0_1px_0_#ffffff12,0_16px_40px_#00000059]',
          'before:absolute before:inset-0 before:-z-10 before:rounded-[inherit]',
          'dark:border-white/[0.08] transition-colors group-hover:border-pink/50',
          className,
        )}
      >
        {children}
      </Card>
    </LinkInternal>
  )
}

interface LandingLinkCardProps {
  title: string
  description: string
  href: string
  icon: ReactElement
  variant: 'product' | 'resource'
  featured?: boolean
}

export function LandingLinkCard({
  title,
  description,
  href,
  icon,
  variant,
  featured,
}: LandingLinkCardProps): ReactElement {
  const product = variant === 'product'
  const wide = product && featured
  const highlighted = !product && featured
  const small = !product && !featured

  return (
    <li
      className={classNames(
        'min-w-0',
        wide && 'sm:col-span-2',
        highlighted && 'col-span-2 md:col-span-1 md:row-span-2',
      )}
    >
      <LandingCard
        href={href}
        small={small}
        className={classNames(
          'grid grid-cols-[1fr_auto] items-center',
          product &&
            'gap-y-8 p-6 md:grid-cols-[auto_1fr_auto] md:items-start md:gap-5',
          wide &&
            'md:p-8 md:before:bg-[radial-gradient(60%_90%_at_top_right,#fa52a01f,transparent)]',
          small && 'content-start gap-y-7 p-5',
          highlighted &&
            'content-between !border-pink/35 p-8 before:bg-[radial-gradient(60%_90%_at_top_right,#fa52a02e,transparent)]',
        )}
      >
        <span
          aria-hidden="true"
          className={classNames(
            'grid place-items-center border shadow-[inset_0_1px_0_#ffffff1a]',
            small
              ? 'size-10 rounded-xl border-accent bg-muted dark:border-white/[0.08] dark:bg-[#262626]'
              : 'border-pink/30 bg-gradient-to-br from-pink/20 from-25% to-pink/[0.04] to-75% text-pink',
            product && 'size-12 rounded-[14px]',
            wide && 'md:size-14 md:rounded-[17px]',
            highlighted && 'size-14 rounded-[17px]',
          )}
        >
          {icon}
        </span>
        <span
          className={classNames(
            'grid place-items-center transition-colors group-hover:text-pink',
            product && 'md:col-start-3 md:row-start-1',
            !small &&
              'size-9 rounded-full border border-accent bg-black/[0.04] dark:border-white/[0.14] dark:bg-white/[0.04]',
            highlighted && 'text-pink',
          )}
        >
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </span>
        <div
          className={classNames(
            'col-span-2',
            product && 'md:col-span-1 md:col-start-2 md:row-start-1',
          )}
        >
          <h3
            className={classNames(
              'font-medium leading-[1.2]',
              small ? 'text-[17px]' : 'tracking-[-0.02em]',
              product && 'text-[1.5rem]',
              wide && 'md:text-[2rem]',
              highlighted && 'text-[2rem]',
            )}
          >
            {title}
          </h3>
          <p
            className={classNames(
              'text-muted-foreground dark:text-neutral-400',
              product && 'mt-2 text-[15px] leading-[23px]',
              small && 'mt-2 text-[13px] leading-5',
              highlighted && 'mt-3 text-base',
            )}
          >
            {description}
          </p>
        </div>
      </LandingCard>
    </li>
  )
}
