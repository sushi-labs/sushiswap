import * as motion from 'framer-motion/client'
import type { ReactElement } from 'react'

const steps = 4

interface RollingStatProps {
  value: string
  delay: number
}

export function RollingStat({ value, delay }: RollingStatProps): ReactElement {
  // Count the whole value so all columns roll through the same intermediate totals.
  const frames = Array.from({ length: steps + 1 }, (_, step) =>
    value.replace(/\d+/, (digits) =>
      String(Math.round((Number(digits) * step) / steps)).padStart(
        digits.length,
        '0',
      ),
    ),
  )

  return (
    <>
      <span className="sr-only motion-reduce:not-sr-only [@media(scripting:none)]:not-sr-only">
        {value}
      </span>
      <motion.span
        aria-hidden="true"
        className="flex h-[1em] w-max select-none items-end overflow-hidden tabular-nums motion-reduce:hidden [@media(scripting:none)]:hidden"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.25 }}
        variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
        transition={{
          duration: 0.5,
          delay,
          delayChildren: delay,
          staggerChildren: 0.025,
        }}
      >
        {Array.from(value, (char, index) => {
          if (!/\d/.test(char)) return char

          return (
            <motion.span
              key={index}
              className="whitespace-pre"
              variants={{ hidden: { y: `${steps}em` }, visible: { y: '0em' } }}
              transition={{ duration: 1, ease: [0.25, 1.2, 0.5, 1] }}
            >
              {frames.map((frame) => frame[index]).join('\n')}
            </motion.span>
          )
        })}
      </motion.span>
    </>
  )
}
