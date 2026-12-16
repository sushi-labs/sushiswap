import { Percent } from 'sushi'
import * as z from 'zod'

const minOutputViolation = z.object({
  code: z.literal('422-06'),
  totalSlippage: z.number().nullable(),
})

export class MinOutputViolationError extends Error {
  constructor(readonly minimumSlippage?: Percent) {
    super('Swap output is below the minimum')
    this.name = 'MinOutputViolationError'
  }
}

export function getMinOutputViolationError(
  body: unknown,
): MinOutputViolationError | undefined {
  const result = minOutputViolation.safeParse(body)
  if (!result.success) return

  // The API reports actual / quoted output - 1. Round the shortfall up to
  // a whole basis point, ignoring floating-point noise at exact boundaries.
  const { totalSlippage } = result.data
  if (totalSlippage === null || totalSlippage >= 0) {
    return new MinOutputViolationError()
  }
  const basisPoints = Math.ceil((-totalSlippage - Number.EPSILON) * 10_000)
  if (basisPoints <= 0 || basisPoints >= 10_000) {
    return new MinOutputViolationError()
  }

  return new MinOutputViolationError(
    new Percent({ numerator: basisPoints, denominator: 10_000 }),
  )
}
