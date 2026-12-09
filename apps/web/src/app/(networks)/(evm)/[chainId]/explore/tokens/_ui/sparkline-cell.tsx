import { type ReactElement, useId, useMemo } from 'react'

type SparklineCellProps = {
  data: number[]
  width: number
  height: number
  /** Fill the area under the line with a fading gradient. */
  area?: boolean
  /** Trend direction when it is known more precisely than the samples' endpoints. */
  positive?: boolean
}

export function SparklineCell({
  data,
  width,
  height,
  area = false,
  positive,
}: SparklineCellProps): ReactElement | null {
  const gradientId = useId()
  const line = useMemo(() => {
    if (!data.length) return null

    const min = Math.min(...data)
    const max = Math.max(...data)
    const range = max - min
    const isPositive = positive ?? data[data.length - 1] >= data[0]

    const points = data
      .map((value, i) => {
        const x = (i / Math.max(data.length - 1, 1)) * width
        const y = range ? height - ((value - min) / range) * height : height / 2
        return `${x},${y}`
      })
      .join(' ')

    return { points, isPositive }
  }, [data, width, height, positive])

  if (!line) return null

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={`h-auto max-w-full overflow-visible ${
        line.isPositive ? 'text-green' : 'text-red'
      }`}
      role="img"
      aria-label="Recent price trend"
    >
      {area ? (
        <>
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity={0.2} />
              <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
            </linearGradient>
          </defs>
          <polygon
            points={`0,${height} ${line.points} ${width},${height}`}
            fill={`url(#${gradientId})`}
          />
        </>
      ) : null}
      <polyline
        fill="none"
        points={line.points}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
