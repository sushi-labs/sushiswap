import { classNames } from '@sushiswap/ui'
import * as motion from 'framer-motion/client'
import type { ReactElement } from 'react'

const steps = 4
const gradient =
  'bg-gradient-to-r from-primary to-[#97426d] bg-clip-text text-transparent dark:to-[#e6b8d3] black:to-[#e6b8d3]'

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
      <span
        className={classNames(
          gradient,
          'sr-only motion-reduce:not-sr-only [@media(scripting:none)]:not-sr-only',
        )}
      >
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
          // Transformed digits need their own text clip. Align each slice across the value.
          const style = {
            backgroundSize: `${value.length * 100}% 100%`,
            backgroundPositionX: `${(index * 100) / Math.max(1, value.length - 1)}%`,
          }
          if (!/\d/.test(char)) {
            return (
              <span key={index} className={gradient} style={style}>
                {char}
              </span>
            )
          }

          return (
            <motion.span
              key={index}
              className={classNames(gradient, 'whitespace-pre')}
              style={style}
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
