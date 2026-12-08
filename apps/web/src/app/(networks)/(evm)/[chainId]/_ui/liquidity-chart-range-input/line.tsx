import type { ScaleLinear } from 'd3'
import { type FC, useMemo } from 'react'

interface LineProps {
  value: number
  xScale: ScaleLinear<number, number>
  innerHeight: number
}

export const Line: FC<LineProps> = ({ value, xScale, innerHeight }) =>
  useMemo(
    () => (
      <line
        opacity={1}
        strokeWidth={1}
        stroke="currentColor"
        fill="none"
        className="text-primary"
        x1={xScale(value)}
        y1="0"
        x2={xScale(value)}
        y2={innerHeight}
      />
    ),
    [value, xScale, innerHeight],
  )
