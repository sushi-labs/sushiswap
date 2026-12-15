import { classNames } from '@sushiswap/ui'
import * as motion from 'framer-motion/client'
import type { ComponentProps, ReactElement } from 'react'

export const sectionFadeDelay = 0.2

export function FadeInSection({
  className,
  ...props
}: ComponentProps<typeof motion.section>): ReactElement {
  return (
    <motion.section
      {...props}
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, margin: '0px 0px -80px' }}
      transition={{ delay: sectionFadeDelay, duration: 0.7, ease: 'easeOut' }}
      className={classNames(
        'motion-reduce:!opacity-100 [@media(scripting:none)]:!opacity-100',
        className,
      )}
    />
  )
}
