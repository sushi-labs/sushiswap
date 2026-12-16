import { describe, expect, it } from 'vitest'
import {
  getMinOutputViolationError,
  MinOutputViolationError,
} from './min-output-violation'

describe('minimum output violations', () => {
  it.each([
    [-0.00621, '0.63%'],
    [0.9944 - 1, '0.56%'],
    [-0.000001, '0.01%'],
    [-0.9999, '99.99%'],
  ] as const)(
    'rounds %s up to the smallest supported tolerance',
    (totalSlippage, expected) => {
      const error = getMinOutputViolationError({
        code: '422-06',
        totalSlippage,
        routeSlippage: -0.0001,
      })
      expect(error?.minimumSlippage?.toPercentString()).toBe(expected)
    },
  )

  it.each([null, 0, 0.01, -0.99999, -1, -2])(
    'offers no setting for unusable slippage %s',
    (totalSlippage) => {
      const error = getMinOutputViolationError({
        code: '422-06',
        totalSlippage,
      })
      expect(error).toBeInstanceOf(MinOutputViolationError)
      expect(error?.minimumSlippage).toBeUndefined()
    },
  )

  it.each([
    { code: '422-05', totalSlippage: -0.02 },
    { code: '422-06', totalSlippage: '-0.02' },
    { code: '422-06', amountOut: '123456' },
  ])('ignores unrelated or malformed errors', (body) => {
    expect(getMinOutputViolationError(body)).toBeUndefined()
  })
})
