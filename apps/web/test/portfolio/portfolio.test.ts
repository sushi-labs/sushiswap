import type { Locator, Page } from '@playwright/test'
import type { PortfolioWalletToken } from '@sushiswap/graph-client/data-api'
import { type EvmToken, SUSHI, USDC } from 'sushi/evm'
import { parseUnits } from 'viem'
import * as z from 'zod'
import { getPortfolioUserId } from '~evm/portfolio/_ui/portfolio-overview/get-portfolio-user-id'
import { graphRequest, isLokiPush } from '../api-mocks'
import { chainId } from '../constants'
import { expect, test } from '../fixtures'
import { account } from '../fork'
import { BaseActions } from '../helpers/base'
import type { NetworkMocks } from '../intercept-anvil'

const lokiPush = z.object({
  streams: z.array(
    z.object({
      stream: z.object({ level: z.literal('info') }),
      values: z.array(
        z.tuple([z.string(), z.string(), z.record(z.string(), z.string())]),
      ),
    }),
  ),
})

const walletId = getPortfolioUserId(account.address)
const view = expect.objectContaining({
  action: 'portfolio_currency_viewed',
  wallet_connected: 'true',
  wallet_id: walletId,
  selected_currency: 'USD',
  displayed_currency: 'USD',
  view_id: expect.any(String),
})

function holding(
  token: EvmToken,
  amount: number,
  price: number,
): PortfolioWalletToken {
  return {
    ...token.toJSON(),
    id: token.id,
    balance: parseUnits(String(amount), token.decimals).toString(),
    price,
    amountUSD: amount * price,
    price24hChange: null,
    amountUSD24Change: null,
  }
}

async function mockPortfolio(
  page: Page,
  mocks: NetworkMocks,
): Promise<{
  logs: Record<string, string>[]
  lines: string[]
  walletLogs(): Record<string, string>[]
  currency(code: string): Locator
  rates: { offline: boolean }
}> {
  const logs: Record<string, string>[] = []
  const lines: string[] = []
  mocks.add(async (request) => {
    const url = new URL(request.url)
    if (isLokiPush(request.method, url)) {
      const { streams } = lokiPush.parse(await request.json())
      for (const { values } of streams) {
        for (const [, line, fields] of values) {
          lines.push(line)
          logs.push(fields)
        }
      }
      return new Response(null, { status: 204 })
    }
    if (url.pathname !== '/api/graphql') return
    const { operationName } = graphRequest.parse(await request.json())
    switch (operationName) {
      case 'PortfolioWallet':
        return Response.json({
          data: {
            portfolioWallet: {
              totalUSD: 100,
              tokens: [
                holding(SUSHI[chainId], 30, 2),
                holding(USDC[chainId], 40, 1),
              ],
            },
          },
        })
      case 'PortfolioValueHistory':
        return Response.json({
          data: {
            portfolioValueHistory: {
              totalUSD: 100,
              changeUSD: -25,
              percentChangeUSD: -20,
              points: [],
            },
          },
        })
      case 'SmartPools':
        return Response.json({ data: { smartPools: [] } })
      case 'PortfolioActivity':
        return Response.json({
          data: {
            portfolioActivity: { events: [], pageInfo: { hasNextPage: false } },
          },
        })
    }
  })
  const rates = { offline: false }
  const date = new Date().toISOString().slice(0, 10)
  // Keep enough options to exercise scrolling on a short mobile viewport.
  const quotes = {
    AUD: 1.5,
    CAD: 1.4,
    CHF: 0.9,
    CNY: 7,
    EUR: 0.8,
    GBP: 0.7,
    INR: 85,
    JPY: 150,
    MXN: 18,
    NZD: 1.7,
  }
  const names = new Intl.DisplayNames('en', { type: 'currency' })
  const json = Object.entries(quotes).map(([quote, rate]) => ({
    base: 'USD',
    quote,
    name: names.of(quote),
    rate,
    date,
  }))
  await page.route('https://cdn.sushi.com/**/tokens/**', (route) =>
    route.fulfill({ status: 204 }),
  )
  await page.route('/api/fiat-rates', (route) =>
    route.fulfill(rates.offline ? { status: 503 } : { json }),
  )
  return {
    logs,
    lines,
    rates,
    walletLogs: () => logs.filter(({ wallet_id }) => wallet_id),
    currency: (code) =>
      page.getByRole('button', { name: `Display currency, ${code}` }),
  }
}

test('restores fiat use without cookies and recovers from an outage without a USD reset', async ({
  page,
  fork,
  mocks,
}) => {
  const { currency, logs, lines, walletLogs, rates } = await mockPortfolio(
    page,
    mocks,
  )
  const wallet = new BaseActions(page, fork)
  // The test build normally auto-accepts cookies on mount.
  await page.addInitScript(() => {
    Object.defineProperty(document, 'cookie', {
      get: () => '',
      set: () => {},
    })
  })

  await page.goto('/portfolio')
  await expect
    .poll(() => logs)
    .toEqual([
      expect.objectContaining({
        action: 'portfolio_currency_viewed',
        wallet_connected: 'false',
      }),
    ])
  expect(logs[0]).not.toHaveProperty('wallet_id')
  await wallet.connect()
  await expect(page.getByText('$100.00', { exact: true })).toHaveCount(2)
  const sushi = page
    .getByRole('row')
    .filter({ hasText: 'SUSHI' })
    .getByRole('cell')
  const usdHolding = ['$2.00', '30 SUSHI', '$60.00']
  const eurHolding = ['€1.60', '30 SUSHI', '€48.00']
  await expect(sushi).toContainText(usdHolding)
  await expect.poll(walletLogs).toEqual([view])
  const firstView = walletLogs()[0].view_id

  await currency('USD').click()
  await page.getByPlaceholder('Search currency').fill('euro')
  await expect(
    page.getByRole('option', { name: /EUR/, selected: true }),
  ).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.getByText('€80.00', { exact: true })).toHaveCount(2)
  await expect(sushi).toContainText(eurHolding)
  await expect(page.getByText('-€20.00 (-20.00%) past 24h')).toBeVisible()
  await expect.poll(walletLogs).toEqual([
    view,
    expect.objectContaining({
      action: 'portfolio_currency_opened',
      wallet_id: walletId,
      selected_currency: 'USD',
    }),
    expect.objectContaining({
      action: 'portfolio_currency_changed',
      wallet_id: walletId,
      previous_currency: 'USD',
      selected_currency: 'EUR',
    }),
    expect.objectContaining({
      action: 'portfolio_currency_used',
      wallet_id: walletId,
      selected_currency: 'EUR',
      view_id: firstView,
    }),
  ])
  expect(lines).toContainEqual(
    expect.stringContaining('action=portfolio_currency_changed'),
  )
  expect(JSON.stringify({ lines, logs }).toLowerCase()).not.toContain(
    account.address.toLowerCase(),
  )

  logs.length = 0
  rates.offline = true
  await page.reload()
  await wallet.connect()
  await expect(
    page.getByText('EUR rate unavailable. Showing USD.'),
  ).toBeVisible()
  await expect(page.getByText('$100.00', { exact: true })).toHaveCount(2)
  await expect(sushi).toContainText(usdHolding)
  await expect.poll(walletLogs).toEqual([
    expect.objectContaining({
      action: 'portfolio_currency_viewed',
      wallet_id: walletId,
      selected_currency: 'EUR',
      displayed_currency: 'USD',
    }),
  ])
  const secondView = walletLogs()[0].view_id
  expect(secondView).not.toBe(firstView)

  rates.offline = false
  await currency('USD').click()
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByText(/1 USD ≈ 0.8 EUR/)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(currency('EUR')).toBeVisible()
  await expect(sushi).toContainText(eurHolding)
  await expect.poll(walletLogs).toEqual([
    expect.objectContaining({ action: 'portfolio_currency_viewed' }),
    expect.objectContaining({ action: 'portfolio_currency_opened' }),
    expect.objectContaining({
      action: 'portfolio_currency_used',
      wallet_id: walletId,
      selected_currency: 'EUR',
      view_id: secondView,
    }),
  ])
})

test('logs an explicit USD reset in drilldown without sending analytics events', async ({
  page,
  fork,
  mocks,
}) => {
  const { currency, walletLogs } = await mockPortfolio(page, mocks)
  const wallet = new BaseActions(page, fork)
  await page.goto('/portfolio')
  await wallet.connect()
  await expect(currency('USD')).toBeVisible()
  await expect
    .poll(() => page.evaluate(() => document.cookie))
    .toContain('analytical')
  await expect.poll(walletLogs).toEqual([view])
  await page.setViewportSize({ width: 390, height: 560 })
  // Reselecting USD doesn't change the preference or count as a reset.
  await currency('USD').click()
  await page.getByRole('option', { name: /USD/ }).click()
  await currency('USD').click()
  await page.getByRole('option', { name: /EUR/ }).click()
  await expect(currency('EUR')).toBeVisible()
  await currency('EUR').click()
  await expect(page.getByText(/1 USD ≈ 0.8 EUR/)).toBeInViewport({ ratio: 1 })
  await page.getByRole('option', { name: /USD/ }).click()
  await expect(currency('USD')).toBeVisible()
  await expect
    .poll(() => walletLogs().map(({ action }) => action))
    .toEqual([
      'portfolio_currency_viewed',
      'portfolio_currency_opened',
      'portfolio_currency_opened',
      'portfolio_currency_changed',
      'portfolio_currency_used',
      'portfolio_currency_opened',
      'portfolio_currency_changed',
      'portfolio_currency_reset',
    ])
  for (const event of walletLogs().slice(-2)) {
    expect(event).toMatchObject({
      wallet_id: walletId,
      previous_currency: 'EUR',
      selected_currency: 'USD',
    })
  }
  expect(
    await page.evaluate(() => {
      const {
        dataLayer = [],
      }: Window & { dataLayer?: Record<string, unknown>[] } = window
      return dataLayer.filter(
        ({ event }) =>
          typeof event === 'string' && event.startsWith('portfolio_currency_'),
      )
    }),
  ).toEqual([])
})
