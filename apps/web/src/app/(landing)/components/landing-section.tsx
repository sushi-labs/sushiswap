import { Container, classNames } from '@sushiswap/ui'
import type { ReactElement, ReactNode } from 'react'
import { FadeInSection } from './fade-in-section'

interface LandingSectionProps {
  id: string
  title: string
  introduction?: ReactNode
  children: ReactNode
  className?: string
  titleClassName?: string
}

export function LandingSection({
  id,
  title,
  introduction,
  children,
  className,
  titleClassName = 'text-[1.75rem] tracking-[-0.02em] lg:text-[2rem]',
}: LandingSectionProps): ReactElement {
  const headingId = `${id}-heading`

  return (
    <Container
      asChild
      maxWidth="7xl"
      className={classNames(
        'grid scroll-mt-14 gap-5 px-4 pb-6 pt-12 sm:px-6 lg:grid-cols-[minmax(0,15fr)_minmax(0,43fr)] lg:gap-10 lg:py-[60px] xl:px-10',
        className,
      )}
    >
      <FadeInSection id={id} aria-labelledby={headingId}>
        <div>
          <h2
            id={headingId}
            className={classNames('font-medium leading-[1.15]', titleClassName)}
          >
            {title}
          </h2>
          {introduction}
        </div>
        <div className="min-w-0">{children}</div>
      </FadeInSection>
    </Container>
  )
}
