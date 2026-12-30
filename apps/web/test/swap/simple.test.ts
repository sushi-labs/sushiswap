import { NativeAddress } from 'src/lib/constants'
import { Amount, getChainById } from 'sushi'
import {
  defaultQuoteCurrency,
  EvmChainId,
  EvmNative,
  type EvmToken,
  USDC,
  USDT,
  WBTC,
  WETH9,
} from 'sushi/evm'
import { MvmChainId } from 'sushi/mvm'
import { STELLAR_EURC, StellarChainId } from 'sushi/stellar'
import { graphRequest } from '../api-mocks'
import { chainId, nativeAmount, transactionTimeout } from '../constants'
import { expect, test } from '../fixtures'
import { SwapPage } from '../helpers/swap'
import type { NetworkMocks } from '../intercept-anvil'

const native = EvmNative.fromChainId(chainId)
const wnative = native.wrap()
const usdc = USDC[chainId]
const usdt = USDT[chainId]
const wbtc = WBTC[chainId]

function mockTokenLookup(mocks: NetworkMocks, token: EvmToken): void {
  mocks.add(async (request) => {
    if (new URL(request.url).pathname !== '/api/graphql') return
    const { operationName, variables } = graphRequest.parse(
      await request.json(),
    )
    if (
      operationName === 'TokenList' &&
      Number(variables.chainId) === token.chainId &&
      variables.search === token.address
    )
      return Response.json({
        data: {
          tokenList: [
            { ...token.toJSON(), approved: true, approvalStatus: 'APPROVED' },
          ],
        },
      })
  })
}

function mockTokenPage(mocks: NetworkMocks): void {
  mocks.add(async (request) => {
    if (new URL(request.url).pathname !== '/api/graphql') return
    const { operationName } = graphRequest.parse(await request.json())
    if (operationName === 'TokenInfoQuery')
      return Response.json({ data: { exploreTokenInfo: null } })
    if (operationName === 'TokenPriceChartQuery')
      return Response.json({ data: { exploreTokenChart: [] } })
    if (operationName === 'Pools')
      return Response.json({ data: { pools: { count: 0, data: [] } } })
  })
}

test('completes a desktop swap on the token page', async ({
  page,
  fork,
  mocks,
}) => {
  mockTokenPage(mocks)
  const swap = new SwapPage(page, chainId, fork, mocks)
  const path = `/polygon/token/${usdc.address}`
  await swap.mockSwapApi(`test/swap/mock/${chainId}-native-to-usdc.json`)
  await swap.goTo(`${path}?source=explore`)
  const widget = page.locator('.swap-widget')
  await expect(widget.getByRole('button', { name: 'Advanced' })).toBeVisible()
  await expect(
    widget.getByRole('button', { name: 'Swap', exact: true }),
  ).toHaveAttribute('aria-current', 'page')
  await expect(page.locator('#swap-from')).toContainText(native.symbol)
  await expect(page.locator('#swap-to')).toContainText(usdc.symbol)
  await swap.connect()
  await swap.switchNetwork(chainId)
  await swap.inputAmount(nativeAmount)
  await expect(page.locator('[testdata-id=swap-button]')).toBeEnabled({
    timeout: transactionTimeout,
  })
  await expect(page).toHaveURL(
    (url) =>
      url.pathname === path && url.searchParams.get('source') === 'explore',
  )
  await swap.confirm(native, usdc)
  await expect(widget.locator('[testdata-id=swap-from-input]')).toHaveValue('')
  await expect(page).toHaveURL(
    (url) =>
      url.pathname === path &&
      url.searchParams.get('source') === 'explore' &&
      !url.searchParams.has('swapAmount'),
  )
})

test('opens the mobile swap page with the viewed token selected', async ({
  page,
  mocks,
}) => {
  mockTokenPage(mocks)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`/polygon/token/${usdc.address}`)
  const link = page
    .getByRole('main')
    .getByRole('link', { name: 'Swap', exact: true })
  const href = `/polygon/swap?token1=${usdc.address}`
  await expect(link).toHaveAttribute('href', href)
  await expect(link).toBeInViewport()
  await link.click()
  await expect(page).toHaveURL(href)
  await expect(page.locator('#swap-to')).toContainText(usdc.symbol)
})

test('WETH defaults to buying native ETH with an empty input on desktop and mobile', async ({
  page,
  mocks,
}) => {
  mockTokenPage(mocks)
  const weth = EvmNative.fromChainId(EvmChainId.BASE).wrap()
  await page.goto(`/base/token/${weth.address}`)
  const input = page.locator('#swap-from')
  const output = page.locator('#swap-to')
  await expect(input).toHaveText('Select token')
  await expect(output).toHaveText('ETH')
  const messages = [
    ...(await page.pageErrors()).map((error) => error.message),
    ...(await page.consoleMessages()).map((message) => message.text()),
  ]
  expect(
    messages.filter((message) =>
      /hydration|Minified React error #418/i.test(message),
    ),
  ).toEqual([])
  await page.getByRole('button', { name: 'Switch tokens' }).click()
  await expect(input).toHaveText('ETH')
  await expect(output).toHaveText('Select token')

  await page.setViewportSize({ width: 390, height: 844 })
  await page
    .getByRole('main')
    .getByRole('link', { name: 'Swap', exact: true })
    .click()
  await expect(page).toHaveURL('/base/swap?token0=&token1=NATIVE')
  await expect(input).toHaveText('Select token')
  await expect(output).toHaveText('ETH')
  await input.click()
  await page
    .locator(
      `[testdata-id="token-selector-chip-${USDC[EvmChainId.BASE].address}"] button`,
    )
    .click()
  await expect(input).toHaveText('USDC')
  await expect(output).toHaveText('ETH')
})

test('bridged WETH keeps the ETH token on chains with a different native currency', async ({
  page,
  mocks,
}) => {
  mockTokenPage(mocks)
  const weth = WETH9[chainId]
  mockTokenLookup(mocks, weth)
  await page.goto(`/polygon/token/${weth.address}`)
  await expect(page.locator('#swap-from')).toHaveText('Select token')
  await expect(page.locator('#swap-to')).toHaveText('WETH')
})

test('Get Started carries the landing widget pair and amount to the swap page', async ({
  page,
  mocks,
}) => {
  mocks.add(async (request) => {
    if (new URL(request.url).pathname !== '/api/graphql') return
    const { operationName } = graphRequest.parse(await request.json())
    if (operationName === 'TokensQuery')
      return Response.json({ data: { exploreTokens: [] } })
    if (operationName === 'TokenPriceChartQuery')
      return Response.json({ data: { exploreTokenChart: [] } })
  })

  const base = EvmChainId.BASE
  await page.goto(
    `/?chainId0=${base}&token0=NATIVE&token1=${USDC[base].address}`,
  )
  const widget = page.locator('.swap-widget:visible')
  const getStarted = widget.getByRole('link', {
    name: 'Get Started',
    exact: true,
  })
  await expect(getStarted).toBeVisible()
  await widget.getByRole('button', { name: 'Switch tokens' }).click()
  await expect(widget.locator('#swap-from')).toContainText('USDC')
  const input = widget.locator('[testdata-id=swap-from-input]')
  await input.fill('12.5')
  await expect(getStarted).toHaveAttribute(
    'href',
    /[?&]swapAmount=12\.5(?:&|$)/,
  )
  await getStarted.click()

  await expect(page).toHaveURL(/\/base\/swap\?/)
  await expect(widget.locator('#swap-from')).toContainText('USDC')
  await expect(widget.locator('#swap-to')).toContainText('ETH')
  await expect(input).toHaveValue('12.5')
  await expect(getStarted).toHaveCount(0)
  await expect(
    widget.getByRole('button', { name: 'Connect Wallet' }),
  ).toBeVisible()
})

test('retired Aptos links land on the main swap page', async ({ page }) => {
  await test.step('Redirect the legacy Aptos host to Sushi Swap', async () => {
    const response = await page.request.get('/explore/pools', {
      headers: { host: 'aptos.sushi.com' },
      maxRedirects: 0,
    })

    expect(response.status()).toBe(308)
    expect(response.headers().location).toBe('https://sushi.com/swap')
  })

  for (const path of [
    '/aptos',
    '/aptos/swap',
    '/aptos/pool/add',
    '/aptos/explore/pools',
    `/${MvmChainId.APTOS}/swap`,
  ]) {
    await test.step(`Follow ${path}`, async () => {
      const response = await page.goto(path)

      expect(response?.status()).toBe(200)
      expect(response?.request().redirectedFrom()?.url()).toBe(
        new URL('/swap', page.url()).href,
      )
      await expect(page).toHaveURL(/\/ethereum\/swap$/)
      await expect(page.locator('#swap-from')).toBeVisible()
    })
  }
})

test('retired Aptos is absent from the header and swap network selectors', async ({
  page,
}) => {
  await page.goto('/ethereum/swap')

  await test.step('Search the header network menu', async () => {
    await page.locator('[testdata-id=network-selector-button]').click()
    const search = page.getByPlaceholder('Search network', { exact: true })
    await search.fill('Base')
    await expect(
      page.locator(`[testdata-id=network-selector-${EvmChainId.BASE}]`),
    ).toBeVisible()

    await search.fill('Aptos')
    await expect(
      page.getByText('No network found.', { exact: true }),
    ).toBeVisible()
    await search.press('Escape')
    await expect(search).toBeHidden()
  })

  await test.step('Search the swap token network menu', async () => {
    await page.locator('#swap-to').click()
    await expect(
      page.getByRole('button', { name: 'Aptos', exact: true }),
    ).toHaveCount(0)
    await expect(
      page.locator(`[testdata-id=network-selector-${EvmChainId.BASE}]`),
    ).toBeVisible()
    await page.getByRole('button', { name: 'More networks' }).click()
    const search = page.getByPlaceholder('Search network', { exact: true })
    await search.fill('Base')
    await expect(
      page.locator(`[testdata-id=network-selector-more-${EvmChainId.BASE}]`),
    ).toHaveCount(0)

    await search.fill('Plasma')
    await expect(
      page.locator(`[testdata-id=network-selector-more-${EvmChainId.PLASMA}]`),
    ).toBeVisible()

    await search.fill('Aptos')
    await expect(
      page.getByText('No network found.', { exact: true }),
    ).toBeVisible()
  })
})

for (const side of ['from', 'to'] as const) {
  test(`keeps a Stellar token outside the routing catalogs on the ${side} side`, async ({
    page,
    mocks,
  }) => {
    const stellar = StellarChainId.STELLAR
    const eurc = STELLAR_EURC[stellar]
    mocks.add(async (request) => {
      const { pathname } = new URL(request.url)
      if (pathname === `/price/v1/${stellar}`) return Response.json({})
      if (pathname !== '/api/graphql') return
      const { operationName, variables } = graphRequest.parse(
        await request.json(),
      )
      if (Number(variables.chainId) !== stellar) return
      if (operationName === 'TokenList')
        return Response.json({
          data: {
            tokenList: [
              {
                ...eurc.toJSON(),
                approved: true,
                approvalStatus: 'APPROVED',
                stellarMetadata: { issuer: eurc.issuer },
              },
            ],
          },
        })
    })

    await page.goto(`/polygon/swap?token0=NATIVE&token1=${usdc.address}`)
    const selected = page.locator(`#swap-${side}`)
    const opposite = page.locator(side === 'from' ? '#swap-to' : '#swap-from')
    const oppositeSymbol = side === 'from' ? usdc.symbol : native.symbol
    await selected.click()
    await page.getByRole('button', { name: 'More networks' }).click()
    await page
      .getByPlaceholder('Search network', { exact: true })
      .fill('Stellar')
    await page.locator(`[testdata-id=network-selector-more-${stellar}]`).click()
    await page
      .locator(
        `[testdata-id=token-selector-chip-${eurc.address.toLowerCase()}] button`,
      )
      .click()

    await expect(selected).toHaveText(eurc.symbol)
    await expect(opposite).toHaveText(oppositeSymbol)
    await page.reload()
    await expect(selected).toHaveText(eurc.symbol)
    await expect(opposite).toHaveText(oppositeSymbol)
  })
}

test('resets an unsupported pair without leaving the token page', async ({
  page,
  mocks,
}) => {
  const token = EvmNative.fromChainId(EvmChainId.BASE).wrap()
  const quote = defaultQuoteCurrency[EvmChainId.ETHEREUM]
  mockTokenPage(mocks)
  mockTokenLookup(mocks, quote)

  const path = `/base/token/${token.address}`
  await page.goto(`${path}?chainId1=${EvmChainId.FILECOIN}&token1=NATIVE`)
  await expect(page.locator('#swap-from')).toContainText('ETH')
  await expect(page.locator('#swap-to')).toContainText(quote.symbol)
  await expect(page).toHaveURL((url) => url.pathname === path)
})

test('opens a fresh Ethereum swap for an unsupported pair', async ({
  page,
  mocks,
}) => {
  const ethereum = EvmChainId.ETHEREUM
  const quote = defaultQuoteCurrency[ethereum]
  mockTokenLookup(mocks, quote)

  await page.goto(
    `/filecoin/swap?chainId1=${ethereum}&token0=NATIVE&token1=${USDC[ethereum].address}&swapAmount=2.5`,
  )
  await expect(page).toHaveURL((url) => url.pathname === '/ethereum/swap')
  await expect(page.locator('#swap-from')).toContainText('ETH')
  await expect(page.locator('#swap-to')).toContainText(quote.symbol)
  const amount = page.locator('[testdata-id=swap-from-input]')
  await expect(amount).toHaveValue('')
  await amount.fill('1.25')
  await expect(page).toHaveURL(
    (url) => url.searchParams.get('swapAmount') === '1.25',
  )
})

test('selecting a network and token switches swap modes on the same page', async ({
  page,
  fork,
  mocks,
}, testInfo) => {
  const swapPage = new SwapPage(page, chainId, fork, mocks)
  await swapPage.goTo(`/${getChainById(chainId).key}/swap`)
  await expect(page.locator('#swap-to')).toBeVisible()
  const initialUrl = page.url()
  const destination = EvmChainId.BASE

  async function expectLimitLink(href: string): Promise<void> {
    const advanced = page.getByRole('button', { name: 'Advanced', exact: true })
    const limit = page.getByRole('link', { name: 'Limit', exact: true })
    await expect(advanced).toBeEnabled()
    await advanced.hover()
    await expect(limit).toHaveAttribute('href', href)
    await page.getByRole('link', { name: 'Swap', exact: true }).hover()
    await expect(limit).toBeHidden()
  }

  await expectLimitLink('/polygon/limit')

  await page.locator('#swap-to').click()
  await page.locator(`[testdata-id=network-selector-${destination}]`).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  expect(page.url()).toBe(initialUrl)
  await page.screenshot({ path: testInfo.outputPath('network-selector.png') })
  await page
    .locator(`[testdata-id="token-selector-chip-${NativeAddress}"] button`)
    .click()
  await expect
    .poll(() => new URL(page.url()).searchParams.get('chainId1'))
    .toBe(String(destination))
  expect(new URL(page.url()).pathname).toBe(new URL(initialUrl).pathname)

  await page.reload()
  await expect(page.locator('#swap-from')).toBeVisible()
  await expect(page.locator('#swap-to')).toContainText('ETH')
  expect(new URL(page.url()).searchParams.get('chainId0')).toBe(String(chainId))
  expect(new URL(page.url()).searchParams.get('chainId1')).toBe(
    String(destination),
  )

  await page.locator('#swap-from').click()
  await page.locator(`[testdata-id=network-selector-${destination}]`).click()
  await page
    .locator(
      `[testdata-id="token-selector-chip-${USDC[destination].address.toLowerCase()}"] button`,
    )
    .click()
  await expect
    .poll(() => new URL(page.url()).searchParams.get('chainId0'))
    .toBe(String(destination))
  await expect
    .poll(() => new URL(page.url()).pathname)
    .toBe(`/${getChainById(destination).key}/swap`)
  await expect(page.locator('#swap-from')).toContainText('USDC')
  await expect(page.locator('#swap-to')).toContainText('ETH')
  await expect(
    page.locator('[testdata-id=network-selector-button]'),
  ).toContainText('Base')
  await expectLimitLink('/base/limit')

  await page.reload()
  await expect(page.locator('#swap-from')).toContainText('USDC')
  await expect(page.locator('#swap-to')).toContainText('ETH')
  expect(new URL(page.url()).searchParams.get('chainId0')).toBe(
    String(destination),
  )
  expect(new URL(page.url()).searchParams.get('chainId1')).toBe(
    String(destination),
  )

  await page.goBack()
  await expect(page.locator('#swap-from:visible')).toContainText(native.symbol)
  await expect
    .poll(() => new URL(page.url()).pathname)
    .toBe(`/${getChainById(chainId).key}/swap`)
  await expectLimitLink('/polygon/limit')
  expect(new URL(page.url()).searchParams.get('chainId0')).toBe(String(chainId))
  expect(new URL(page.url()).searchParams.get('chainId1')).toBe(
    String(destination),
  )
})

test('Wrap and unwrap', async ({ page, fork, mocks }) => {
  // test.slow()
  const url = `/${chainId}/swap`
  const swapPage = new SwapPage(page, chainId, fork, mocks)
  await swapPage.goTo(url)
  await swapPage.connect()
  await swapPage.switchNetwork(chainId)
  await swapPage.mockSwapApi(`test/swap/mock/${chainId}-wrap.json`)
  await swapPage.wrap(native, wnative, nativeAmount)
  await swapPage.mockSwapApi(`test/swap/mock/${chainId}-unwrap.json`)
  await swapPage.wrap(wnative, native, 'max')
})

test('clearing swap input does not refresh the page', async ({
  page,
  fork,
  mocks,
}) => {
  const url = `/${chainId}/swap`
  const swapPage = new SwapPage(page, chainId, fork, mocks)
  await swapPage.goTo(url)

  const input = page.locator('[testdata-id=swap-from-input]')
  await expect(input).toBeVisible()
  await expect(input).toBeEnabled()

  await input.fill('1')
  await expect(page).toHaveURL(/[?&]swapAmount=1(?:&|$)/)

  await page.evaluate(() => {
    const pageWindow = window as Window & { __swapInputClearMarker?: string }
    pageWindow.__swapInputClearMarker = 'alive'
  })

  await input.press('Backspace')

  await expect(input).toHaveValue('')
  await expect
    .poll(() => new URL(page.url()).searchParams.has('swapAmount'))
    .toBe(false)
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as Window & { __swapInputClearMarker?: string })
            .__swapInputClearMarker,
      ),
    )
    .toBe('alive')
})

test('swap review keeps its height while loading and refreshing a quote', async ({
  page,
  fork,
  mocks,
}) => {
  const swap = new SwapPage(page, chainId, fork, mocks)
  await swap.mockSwapApi(`test/swap/mock/${chainId}-native-to-usdc.json`)
  const initial = Promise.withResolvers<void>()
  const refresh = Promise.withResolvers<void>()
  let requests = 0
  mocks.add(async (request) => {
    if (new URL(request.url).pathname !== `/swap/v7/${chainId}`) return
    requests++
    await (requests === 1 ? initial.promise : refresh.promise)
    return undefined
  })

  await swap.goTo('/polygon/swap')
  await swap.connect()
  await swap.switchNetwork(chainId)
  await swap.prepare(native, usdc, nativeAmount)
  await page.locator('[testdata-id=swap-button]').click()
  const review = page.getByRole('dialog', { name: 'Review Swap' })
  const confirm = review.locator('[testdata-id=confirm-swap-button]')
  function reviewHeight() {
    return review.evaluate((dialog) => dialog.clientHeight)
  }
  try {
    await expect.poll(() => requests).toBe(1)
    await expect(confirm).toBeDisabled()
    const loadingHeight = await reviewHeight()
    initial.resolve()
    await expect(confirm).toBeEnabled()
    expect(await reviewHeight()).toBe(loadingHeight)

    const details = await review.textContent()
    await expect.poll(() => requests).toBeGreaterThan(1)
    expect(await review.textContent()).toBe(details)
    expect(await reviewHeight()).toBe(loadingHeight)
  } finally {
    initial.resolve()
    refresh.resolve()
  }
})

test('swap Native to USDC, then USDC to NATIVE', async ({
  page,
  fork,
  mocks,
}) => {
  const url = `/${chainId}/swap`
  const swapPage = new SwapPage(page, chainId, fork, mocks)
  await swapPage.goTo(url)
  await swapPage.connect()
  await swapPage.switchNetwork(chainId)
  await swapPage.mockSwapApi(`test/swap/mock/${chainId}-native-to-usdc.json`)
  await swapPage.swap(native, usdc, nativeAmount)

  await swapPage.mockSwapApi(`test/swap/mock/${chainId}-usdc-to-native.json`)
  await swapPage.swap(usdc, native, new Amount(usdc, 1_000_000n))
})

test('swap Native to USDT, then USDT to NATIVE', async ({
  page,
  fork,
  mocks,
}) => {
  const url = `/${chainId}/swap`
  const swapPage = new SwapPage(page, chainId, fork, mocks)
  await swapPage.goTo(url)
  await swapPage.connect()
  await swapPage.switchNetwork(chainId)
  await swapPage.mockSwapApi(`test/swap/mock/${chainId}-native-to-usdt.json`)
  await swapPage.swap(native, usdt, nativeAmount)

  await swapPage.mockSwapApi(`test/swap/mock/${chainId}-usdt-to-native.json`)
  await swapPage.swap(usdt, native, new Amount(usdt, 1_000_000n))
})

test('Swap Native to WBTC', async ({ page, fork, mocks }) => {
  // test.slow()
  const url = `/${chainId}/swap`
  const swapPage = new SwapPage(page, chainId, fork, mocks)
  await swapPage.goTo(url)
  await swapPage.connect()
  await swapPage.switchNetwork(chainId)

  await swapPage.mockSwapApi(`test/swap/mock/${chainId}-native-to-wbtc.json`)
  await swapPage.swap(native, wbtc, nativeAmount)
})
