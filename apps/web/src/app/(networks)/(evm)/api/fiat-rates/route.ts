import { parseFiatRates } from 'src/lib/fiat-currency/fiat-rates'

const names = new Intl.DisplayNames('en', { type: 'currency' })

export async function GET(): Promise<Response> {
  try {
    const response = await fetch(
      'https://api.frankfurter.dev/v2/rates?base=USD',
      {
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(5000),
      },
    )
    if (!response.ok) throw new Error('Could not fetch USD exchange rates')

    const rates = parseFiatRates(await response.json()).map((rate) => ({
      ...rate,
      name: names.of(rate.quote),
    }))
    return Response.json(rates, {
      headers: {
        'Cache-Control':
          'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400, stale-if-error=86400',
      },
    })
  } catch {
    return Response.json(
      { error: 'Exchange rates are unavailable' },
      { status: 503 },
    )
  }
}
