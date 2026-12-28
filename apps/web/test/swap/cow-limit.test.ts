import { OrderSigningUtils, OrderStatus } from '@cowprotocol/cow-sdk'
import type { Page } from '@playwright/test'
import { COW_NATIVE_BUY_ADDRESS } from 'src/lib/swap/cow/chains'
import { getCowSettlement, getCowSpender } from 'src/lib/swap/cow/order'
import { historyOrder } from 'src/lib/swap/cow/test-fixtures'
import { EvmChainId, EvmNative, evmAddress, USDC, USDG } from 'sushi/evm'
import {
  concatHex,
  erc20Abi,
  hashTypedData,
  recoverTypedDataAddress,
  toHex,
} from 'viem'
import * as z from 'zod'
import { chainId } from '../constants'
import { expect, test } from '../fixtures'
import { account } from '../fork'
import { BaseActions } from '../helpers/base'

async function approveForCow(page: Page): Promise<void> {
  const approve = page.locator('[testdata-id=approve-erc20-button]')
  await expect(approve).toBeEnabled()
  await approve.click()
  await expect(approve).toBeHidden()
}

function cowQuote(buyAmount: string): Response {
  return Response.json({
    quote: { sellAmount: '1000000000000000000', buyAmount, feeAmount: '0' },
    expiration: new Date(Date.now() + 60_000).toISOString(),
  })
}

test('Robinhood opens Limit from Advanced and quotes through its CoW order book', async ({
  page,
  mocks,
}) => {
  mocks.add((request) => {
    if (request.url === 'https://api.cow.fi/robinhood/api/v1/quote')
      return cowQuote('2500000000')
  })
  await page.goto('/robinhood/swap')
  await page.getByRole('button', { name: 'Advanced', exact: true }).hover()
  await page.getByRole('link', { name: 'Limit', exact: true }).click()
  await expect(page).toHaveURL(/\/robinhood\/limit(?:\?|$)/)
  await page.locator('[testdata-id=cow-sell-input]').fill('1')
  await expect(page.getByText('Market: 2500', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Market', exact: true }).click()
  await expect(page.getByLabel('Limit price (USDG per ETH)')).toHaveValue(
    '2500',
  )
})

test('CoW filters orders locally and edits on the order network', async ({
  page,
  fork,
  mocks,
}) => {
  // Reuse the same UID on both networks to exercise chain-specific selection.
  const active = {
    ...(await historyOrder()),
    owner: account.address,
    receiver: account.address,
    buyToken: COW_NATIVE_BUY_ADDRESS,
    sellToken: USDC[EvmChainId.ETHEREUM].address,
    creationDate: '2026-01-03T00:00:00Z',
  }
  const past = {
    ...active,
    uid: toHex(1, { size: 56 }),
    status: OrderStatus.CANCELLED,
    creationDate: '2026-01-01T00:00:00Z',
  }
  const sellToken = USDG[EvmChainId.ROBINHOOD].address
  mocks.add((request) => {
    const url = new URL(request.url)
    if (url.hostname !== 'api.cow.fi') return
    if (url.pathname.endsWith('/quote')) return cowQuote('2000000000000000000')
    if (url.pathname === `/mainnet/api/v1/orders/${active.uid}`)
      return Response.json(active)
    if (request.method !== 'GET') return
    if (url.pathname.endsWith('/trades')) return Response.json([])
    if (!/\/account\/.*\/orders$/.test(url.pathname)) return
    if (url.pathname.startsWith('/mainnet/'))
      return Response.json([active, past])
    if (url.pathname.startsWith('/robinhood/'))
      return Response.json([
        { ...active, sellToken, creationDate: '2026-01-04T00:00:00Z' },
        { ...past, sellToken, creationDate: '2026-01-02T00:00:00Z' },
      ])
    return Response.json([])
  })
  await page.goto('/polygon/limit')
  await new BaseActions(page, fork).connect()
  await page.getByRole('button', { name: 'View Orders' }).click()
  const dialog = page.getByRole('dialog', { name: 'Limit Orders' })
  const network = dialog.getByRole('combobox', { name: 'Filter by network' })
  const rows = dialog.getByRole('row').filter({
    has: page.getByRole('button', { name: /View order details/ }),
  })
  async function selectNetwork(
    name: 'All' | 'Ethereum' | 'Robinhood',
  ): Promise<void> {
    await network.click()
    await expect(page.getByRole('option', { name: 'All' })).toContainText(
      '2 active',
    )
    for (const chain of ['Ethereum', 'Robinhood']) {
      await expect(page.getByRole('option', { name: chain })).toContainText(
        '1 active',
      )
    }
    await expect(page.getByRole('option', { name: 'Polygon' })).toContainText(
      '0 active',
    )
    await page.getByRole('option', { name }).click()
    await expect(network).toContainText(name)
  }

  await expect(network).toContainText('All')
  await expect(rows).toHaveText([
    /USDG.*Partially filled/,
    /USDC.*Partially filled/,
  ])
  await rows
    .nth(1)
    .getByRole('button', { name: /View order details/ })
    .click()
  const details = page.getByRole('dialog', { name: 'Limit order details' })
  await expect(details.getByText('Ethereum', { exact: true })).toBeVisible()
  await expect(
    details.getByRole('link', { name: 'CoW Explorer' }),
  ).toHaveAttribute(
    'href',
    `https://explorer.cow.fi/mainnet/orders/${active.uid}`,
  )
  await details.getByRole('button', { name: 'Back to orders' }).click()
  await selectNetwork('Ethereum')
  await expect(rows).toHaveText([/USDC.*Partially filled/])
  await dialog.getByRole('tab', { name: 'History' }).click()
  await expect(rows).toHaveText([/USDC.*Cancelled/])
  await selectNetwork('All')
  await expect(rows).toHaveText([/USDG.*Cancelled/, /USDC.*Cancelled/])
  await selectNetwork('Robinhood')
  await expect(rows).toHaveText([/USDG.*Cancelled/])
  await dialog.getByRole('tab', { name: /^Active/ }).click()
  await expect(rows).toHaveText([/USDG.*Partially filled/])
  await rows.getByRole('button', { name: /Cancel order/ }).click()
  await expect(
    details.getByRole('button', { name: /Switch to Robinhood/ }),
  ).toBeVisible()
  await details.getByRole('button', { name: 'Back to orders' }).click()
  await expect(page).toHaveURL(/\/polygon\/limit(?:\?|$)/)
  await selectNetwork('Ethereum')
  await rows.getByRole('button', { name: /View order details/ }).click()
  await details.getByRole('button', { name: 'Edit on Ethereum' }).click()
  await expect(page).toHaveURL(/\/ethereum\/limit(?:\?|$)/)
  await expect(page.getByRole('button', { name: 'Stop editing' })).toBeVisible()
  await expect(
    page.getByRole('textbox', { name: 'Remaining sell amount' }),
  ).toHaveValue('0.75')
})

const hexSchema = z.templateLiteral(['0x', z.string()])

// What the app must post to the orderbook for a Sushi limit order.
const submissionSchema = z
  .object({
    from: evmAddress(),
    appData: z.string(),
    appDataHash: hexSchema,
    signature: hexSchema,
    signingScheme: z.literal('eip712'),
  })
  .passthrough()

const unsignedOrderSchema = z.object({
  sellToken: evmAddress(),
  buyToken: evmAddress(),
  receiver: evmAddress(),
  sellAmount: z.string(),
  buyAmount: z.string(),
  validTo: z.number(),
  appData: hexSchema,
  feeAmount: z.literal('0'),
  kind: z.literal('sell'),
  partiallyFillable: z.literal(true),
  sellTokenBalance: z.literal('erc20'),
  buyTokenBalance: z.literal('erc20'),
})

test('CoW creates, edits and cancels an order with a real token approval', async ({
  page,
  fork,
  mocks,
}) => {
  const orders: Record<string, unknown>[] = []
  mocks.add(async (request) => {
    const url = new URL(request.url)
    if (url.hostname !== 'api.cow.fi') return
    if (url.pathname.endsWith('/quote')) return cowQuote('2000000')
    if (url.pathname.endsWith('/orders') && request.method === 'POST') {
      const submission = submissionSchema.parse(await request.json())
      const order = unsignedOrderSchema.parse({
        ...submission,
        appData: submission.appDataHash,
      })
      const domain = {
        name: 'Gnosis Protocol',
        version: 'v2',
        chainId,
        verifyingContract: getCowSettlement(chainId),
      }
      const typedData = {
        domain,
        types: OrderSigningUtils.getEIP712Types(),
        primaryType: 'Order' as const,
        message: order,
      }
      expect(
        (
          await recoverTypedDataAddress({
            ...typedData,
            signature: submission.signature,
          })
        ).toLowerCase(),
      ).toBe(account.address.toLowerCase())
      expect(order.partiallyFillable).toBe(true)
      expect(order.feeAmount).toBe('0')
      const metadata = z
        .object({
          appCode: z.literal('Sushi'),
          metadata: z.object({
            replacedOrder: z.object({ uid: z.string() }).optional(),
            partnerFee: z.unknown().optional(),
          }),
        })
        .parse(JSON.parse(submission.appData))
      expect(metadata.metadata.partnerFee).toBeUndefined()
      if (metadata.metadata.replacedOrder) {
        const previous = orders.find(
          (item) => item.uid === metadata.metadata.replacedOrder?.uid,
        )
        expect(previous).toBeDefined()
        if (previous) previous.status = 'cancelled'
      }
      const uid = concatHex([
        hashTypedData(typedData),
        submission.from,
        toHex(order.validTo, { size: 4 }),
      ])
      orders.unshift({
        ...order,
        uid,
        owner: submission.from,
        fullAppData: submission.appData,
        status: 'open',
        creationDate: new Date().toISOString(),
        signingScheme: 'eip712',
        executedSellAmountBeforeFees: '0',
        executedSellAmount: '0',
        executedBuyAmount: '0',
      })
      return Response.json(uid)
    }
    if (url.pathname.endsWith('/orders') && request.method === 'DELETE') {
      const cancellation = z
        .object({ orderUids: z.array(z.string()) })
        .parse(await request.json())
      for (const order of orders)
        if (cancellation.orderUids.includes(String(order.uid)))
          order.status = 'cancelled'
      return Response.json({})
    }
    if (/\/account\/.*\/orders$/.test(url.pathname))
      return Response.json(url.pathname.startsWith('/polygon/') ? orders : [])
    if (url.pathname.includes('/orders/')) {
      const order = orders.find(
        (item) => item.uid === url.pathname.split('/').at(-1),
      )
      return order
        ? Response.json(order)
        : Response.json({ errorType: 'NotFound' }, { status: 404 })
    }
    if (url.pathname.endsWith('/trades')) return Response.json([])
    throw new Error(`Unhandled CoW request ${request.method} ${url.pathname}`)
  })
  await page.goto(
    `/polygon/limit?token0=${fork.token.address}&token1=${USDC[chainId].address}`,
  )
  const actions = new BaseActions(page, fork)
  await actions.connect()
  const switchNetwork = page.locator(
    `[testdata-id=switch-network-${chainId}-button]`,
  )
  if (await switchNetwork.isVisible()) await actions.switchNetwork(chainId)
  const input = page.locator('[testdata-id=cow-sell-input]')
  await input.fill('1')
  const price = page.getByLabel('Limit price', { exact: false })
  const receive = page.getByRole('textbox', {
    name: 'Buy: Polygon',
    exact: true,
  })
  await page.getByRole('button', { name: '+10%', exact: true }).click()
  await expect(price).toHaveValue('2.2')
  await expect(receive).toHaveValue('2.2')
  await page.getByRole('button', { name: 'Invert price', exact: true }).click()
  await expect(price).toHaveValue('0.454545')
  await expect(receive).toHaveValue('2.2')
  await page.getByRole('button', { name: '−10%', exact: true }).click()
  await expect(price).toHaveValue('0.45')
  await expect(receive).toHaveValue('2.22222')
  await page.getByRole('button', { name: 'Market', exact: true }).click()
  await expect(price).toHaveValue('0.5')
  await expect(receive).toHaveValue('2')
  await page.getByRole('button', { name: 'Invert price', exact: true }).click()
  await page.getByLabel('Limit price', { exact: false }).fill('3')
  const expiry = page.getByRole('tablist', { name: 'Order expiry' })
  await expect(
    expiry.getByRole('tab', { name: '1 week', exact: true }),
  ).toHaveAttribute('aria-selected', 'true')
  await expiry.getByRole('tab', { name: '1 day', exact: true }).click()
  await expect(
    expiry.getByRole('tab', { name: '1 day', exact: true }),
  ).toHaveAttribute('aria-selected', 'true')
  // The approval checker approves this order plus the account's open orders.
  await approveForCow(page)
  await expect
    .poll(() =>
      fork.client.readContract({
        address: fork.token.address,
        abi: erc20Abi,
        functionName: 'allowance',
        args: [account.address, getCowSpender(chainId)],
      }),
    )
    .toBe(10n ** 18n)
  await page
    .getByRole('button', { name: 'Review limit order', exact: true })
    .click()
  await page.getByRole('button', { name: 'Place order', exact: true }).click()
  const success = page.getByRole('dialog', { name: 'Limit order placed' })
  await expect(success).toBeVisible()
  expect(orders).toHaveLength(1)
  expect(orders[0]?.buyAmount).toBe('3000000')
  expect(Number(orders[0]?.validTo)).toBeGreaterThan(
    Math.floor(Date.now() / 1000) + 86_000,
  )
  expect(Number(orders[0]?.validTo)).toBeLessThanOrEqual(
    Math.floor(Date.now() / 1000) + 86_400,
  )
  await success.getByRole('button', { name: 'Place another order' }).click()
  const viewOrders = page.getByRole('button', {
    name: 'View Orders',
    exact: true,
  })
  const history = page.getByRole('dialog', { name: 'Limit Orders' })
  await expect(history).toBeHidden()
  await viewOrders.click()
  await expect(history.getByRole('table')).toBeVisible()
  const openOrder = page.getByRole('button', { name: /FT.*Open/ })
  await expect(openOrder).toBeVisible()
  const desktopViewport = page.viewportSize()
  if (!desktopViewport) throw new Error('The fork suite needs a viewport')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(history.getByRole('table')).toBeHidden()
  await expect(openOrder).toBeVisible()
  const network = history.getByRole('combobox', { name: 'Filter by network' })
  const polygon = page.getByRole('option', { name: 'Polygon' })
  await network.click()
  await expect(polygon).toContainText('1 active')
  await page.keyboard.press('Escape')
  await expect(history.getByRole('progressbar')).toHaveAttribute(
    'aria-valuenow',
    '0',
  )
  await history.getByRole('button', { name: 'Cancel order' }).click()
  await expect(
    page.getByRole('button', { name: 'Cancel without gas' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Back to orders' }).click()
  await page.setViewportSize(desktopViewport)
  await expect(history.getByRole('table')).toBeVisible()
  await openOrder.click()
  await page.getByRole('button', { name: 'Edit order', exact: true }).click()
  await expect(input).toHaveValue('1')
  await page.getByLabel('Limit price', { exact: false }).fill('4')
  await page
    .getByRole('button', { name: 'Review changes', exact: true })
    .click()
  await page.getByRole('button', { name: 'Replace order', exact: true }).click()
  await expect(success).toBeVisible()
  expect(orders).toHaveLength(2)
  expect(orders[0]?.buyAmount).toBe('4000000')
  expect(orders[1]?.status).toBe('cancelled')
  expect(orders[0]?.validTo).toBe(orders[1]?.validTo)
  await success.getByRole('button', { name: 'Place another order' }).click()
  await viewOrders.click()
  const filters = history.getByRole('tablist', { name: 'Filter orders' })
  await filters.getByRole('tab', { name: 'History' }).click()
  await expect(
    history.getByRole('button', { name: /FT.*Cancelled/ }),
  ).toBeVisible()
  await expect(
    history.getByRole('button', { name: 'Cancel order' }),
  ).toHaveCount(0)
  await filters.getByRole('tab', { name: /^Active/ }).click()
  const replacement = history
    .getByRole('row')
    .filter({ hasText: '4 USDC' })
    .getByRole('button', { name: /FT.*Open/ })
  await expect(replacement).toBeVisible()
  await expect(page.getByRole('button', { name: /FT.*Cancelled/ })).toHaveCount(
    0,
  )
  await replacement.click()
  await page.getByRole('button', { name: 'Cancel order', exact: true }).click()
  await page
    .getByRole('button', { name: 'Back to orders', exact: true })
    .click()
  await replacement.click()
  await expect(
    page.getByRole('button', { name: 'Cancel without gas' }),
  ).toBeHidden()
  await page.getByRole('button', { name: 'Cancel order', exact: true }).click()
  await page.getByRole('button', { name: 'Cancel without gas' }).click()
  await expect.poll(() => orders[0]?.status).toBe('cancelled')
  await expect(page.getByText('No open orders found.')).toBeVisible()
  await network.click()
  await expect(polygon).toContainText('0 active')
})

test('CoW reports unavailable quotes without exposing an order submission', async ({
  page,
  fork,
  mocks,
}) => {
  mocks.add((request) =>
    new URL(request.url).hostname === 'api.cow.fi'
      ? Response.json(
          { errorType: 'NoLiquidity', description: 'No liquidity' },
          { status: 400 },
        )
      : undefined,
  )
  await page.goto(
    `/polygon/limit?token0=${fork.token.address}&token1=${USDC[chainId].address}`,
  )
  const actions = new BaseActions(page, fork)
  await actions.connect()
  const switchNetwork = page.locator(
    `[testdata-id=switch-network-${chainId}-button]`,
  )
  if (await switchNetwork.isVisible()) await actions.switchNetwork(chainId)
  await page.locator('[testdata-id=cow-sell-input]').fill('1')
  await page.getByLabel('Limit price', { exact: false }).fill('3')
  await expect(
    page.getByText('CoW cannot find liquidity for this pair and amount.', {
      exact: false,
    }),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: '+10%', exact: true }),
  ).toBeDisabled()
  await expect(
    page.getByRole('button', { name: 'Review limit order', exact: true }),
  ).toBeDisabled()
})

test('Legacy Orbs limits have no creation controls', async ({ page }) => {
  await page.goto('/katana/limit')
  await expect(page).toHaveURL(/\/katana\/limit-legacy$/)
  await expect(
    page.getByRole('heading', { name: 'Limit (Legacy)' }),
  ).toBeVisible()
  await expect(page.locator('[testdata-id=cow-sell-input]')).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Orders', exact: true }),
  ).toBeVisible()
})

test('CoW native sell wraps only the shortfall and does not wrap again on retry', async ({
  page,
  fork,
  mocks,
}) => {
  mocks.add(async (request) => {
    const url = new URL(request.url)
    if (url.hostname !== 'api.cow.fi') return
    if (url.pathname.endsWith('/quote')) return cowQuote('2000000')
    if (/\/account\/.*\/orders$/.test(url.pathname)) return Response.json([])
    if (url.pathname.endsWith('/orders') && request.method === 'POST') {
      // Record the wrapped balance at submission; the order itself is rejected.
      postedWithBalance.push(await balance())
      return Response.json({ errorType: 'NoLiquidity' }, { status: 400 })
    }
    throw new Error(`Unhandled CoW request ${request.method} ${url.pathname}`)
  })
  const postedWithBalance: bigint[] = []
  const wrapped = EvmNative.fromChainId(chainId).wrap()
  const balance = () =>
    fork.client.readContract({
      address: wrapped.address,
      abi: erc20Abi,
      functionName: 'balanceOf',
      args: [account.address],
    })
  const allowance = () =>
    fork.client.readContract({
      address: wrapped.address,
      abi: erc20Abi,
      functionName: 'allowance',
      args: [account.address, getCowSpender(chainId)],
    })
  const before = await balance()
  // Only the native amount the wrapped balance does not cover is wrapped.
  expect(before).toBeLessThan(10n ** 18n)
  await page.goto(
    `/polygon/limit?token0=NATIVE&token1=${USDC[chainId].address}`,
  )
  const actions = new BaseActions(page, fork)
  await actions.connect()
  if (
    await page
      .locator(`[testdata-id=switch-network-${chainId}-button]`)
      .isVisible()
  )
    await actions.switchNetwork(chainId)
  await page.locator('[testdata-id=cow-sell-input]').fill('1')
  await page.getByLabel('Limit price', { exact: false }).fill('3')
  await approveForCow(page)
  await expect.poll(allowance).toBe(10n ** 18n)
  await page
    .getByRole('button', { name: 'Review limit order', exact: true })
    .click()
  const confirm = page.getByRole('button', {
    name: 'Place order',
    exact: true,
  })
  const rejected = page.getByText(
    'CoW cannot find liquidity for this pair and amount.',
  )
  await confirm.click()
  await expect(rejected).toBeVisible()
  expect(await balance()).toBe(10n ** 18n)
  expect(postedWithBalance).toEqual([10n ** 18n])
  // A retry after the rejected submission signs again but does not re-wrap.
  await confirm.click()
  await expect.poll(() => postedWithBalance).toEqual([10n ** 18n, 10n ** 18n])
  expect(await balance()).toBe(10n ** 18n)
})
