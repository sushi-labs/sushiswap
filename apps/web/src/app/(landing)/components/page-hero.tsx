import type { ReactElement } from 'react'
import { FadeInSection } from './fade-in-section'

interface PageHeroProps {
  titleId: string
  title: string
  description: string
}

export function PageHero({
  titleId,
  title,
  description,
}: PageHeroProps): ReactElement {
  return (
    <FadeInSection
      aria-labelledby={titleId}
      className="flex flex-col items-center gap-4 px-4 pb-10 pt-14 text-center lg:gap-5 lg:pb-20 lg:pt-32"
    >
      <h1
        id={titleId}
        className="text-[2.5rem] leading-[1.05] tracking-[-0.035em] lg:text-[4rem]"
      >
        {title}
      </h1>
      <p className="max-w-[35rem] text-muted-foreground lg:text-[17px]">
        {description}
      </p>
    </FadeInSection>
  )
}
