import ms from 'ms'
import * as z from 'zod'

// Allow time for weekends and bank holidays when reusing cached data.
const MAX_RATE_AGE = ms('5d')

// Use the same ISO list on the server and in browsers with older currency data.
// The feed also quotes metals and special drawing rights.
export const fiatCodeSchema = z
  .currencyCode()
  .refine(
    (code) => !['XAG', 'XAU', 'XPD', 'XPT', 'XDR', 'XTS', 'XXX'].includes(code),
  )

const rateSchema = z.object({
  base: z.literal('USD'),
  quote: fiatCodeSchema.refine((code) => code !== 'USD'),
  name: z.string().optional(),
  rate: z.number().positive(),
  date: z.iso.date(),
})

export type FiatRate = z.infer<typeof rateSchema>

export function isFreshRate({ date }: FiatRate, now: number): boolean {
  const age = now - Date.parse(date)
  return age >= 0 && age < MAX_RATE_AGE
}

export function parseFiatRates(data: unknown): FiatRate[] {
  if (!Array.isArray(data)) throw new Error('Invalid exchange rate feed')

  const now = Date.now()
  const rates = new Map<string, FiatRate>()
  for (const row of data) {
    const result = rateSchema.safeParse(row)
    if (!result.success || !isFreshRate(result.data, now)) continue
    const rate = result.data
    const previous = rates.get(rate.quote)
    if (!previous || rate.date > previous.date) rates.set(rate.quote, rate)
  }
  if (!rates.size) throw new Error('No current USD exchange rates')
  return [...rates.values()]
}
