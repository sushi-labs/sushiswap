import { merklDistributor } from 'src/lib/wagmi/hooks/rewards/abis/merkl-distributor'
import {
  EvmChainId,
  EvmNative,
  Fee,
  isSushiSwapV2ChainId,
  isSushiSwapV3ChainId,
  SushiSwapV3FeeAmount,
} from 'sushi/evm'
import { toHex, zeroHash } from 'viem'
import { graphRequest } from '../api-mocks'
import { chainId, transactionTimeout } from '../constants'
import { expect, test } from '../fixtures'
import { account } from '../fork'
import { PoolPage } from '../helpers/pool'
import type { NetworkMocks } from '../intercept-anvil'
import {
  lpBalance,
  mintedPosition,
  positionLiquidity,
  seedV2Pool,
  seedV3Position,
  transferPosition,
} from './state'
import { mockV4Positions, v4PositionsFixture } from './v4-positions-fixture'

const NATIVE_TOKEN = EvmNative.fromChainId(chainId)

function mockExplorePools(mocks: NetworkMocks): void {
  mocks.add(async (request) => {
    if (new URL(request.url).pathname !== '/api/graphql') return
    const { operationName } = graphRequest.parse(await request.json())
    if (operationName === 'SushiDayBuckets') {
      return Response.json({
        data: { sushiDayBuckets: { v2: [], v3: [], v4: [] } },
      })
    }
    if (operationName === 'Pools') {
      return Response.json({ data: { pools: { count: 0, data: [] } } })
    }
  })
}

test('refreshes claimed rewards despite a stale Merkl response after reload', async ({
  page,
  fork,
  mocks,
}) => {
  const { address } = merklDistributor
  // A one-token distributor on the isolated fork. The two-address getter
  // returns (slot 127, 0, 0). A claim stores amounts[0] from calldata there.
  await fork.client.setCode({
    address,
    bytecode: '0x36604414600f5761012435607f55005b607f5460005260606000f3',
  })
  await fork.client.setStorageAt({
    address,
    index: 127,
    value: toHex(2, { size: 32 }),
  })
  let amount = '10'
  mockV4Positions(mocks)
  mocks.add(async (request) => {
    const url = new URL(request.url)
    if (url.pathname === '/api/graphql') {
      const { operationName } = graphRequest.parse(await request.json())
      if (operationName === 'V2PositionsQuery')
        return Response.json({ data: { v2LiquidityPositions: [] } })
    }
    if (
      url.hostname !== 'api.merkl.xyz' ||
      !url.pathname.endsWith('/rewards') ||
      url.searchParams.get('chainId') !== String(chainId)
    )
      return
    return Response.json([
      {
        chain: { id: chainId },
        rewards: [
          {
            root: zeroHash,
            recipient: account.address,
            amount,
            claimed: '0',
            pending: '0',
            proofs: [],
            token: {
              address: fork.token.address,
              chainId,
              symbol: 'FT',
              decimals: 0,
              price: 1,
            },
          },
        ],
      },
    ])
  })

  const pool = new PoolPage(page, chainId, fork)
  await page.goto('/polygon/pool?tab=all')
  await pool.connect()
  const summary = page
    .getByText('Total unclaimed rewards', { exact: true })
    .locator('../../..')
  await expect(summary).toContainText('$8.00')
  await page.getByRole('button', { name: 'Claim Rewards', exact: true }).click()
  const list = page.getByRole('dialog', { name: /Claimable Rewards/ })
  await pool.switchNetwork(chainId)
  await list.getByRole('button', { name: 'Claim Rewards', exact: true }).click()
  const claim = page.getByRole('button', { name: 'Claim', exact: true })
  await expect(claim).toBeEnabled()
  await pool.transact('Claim rewards', () => claim.click())
  await expect(
    page.getByText('You successfully claimed your rewards'),
  ).toBeVisible()
  await page.locator('[testdata-id=close-claim-rewards-button]').click()
  await expect(list).toContainText('Claimable Rewards (0)')
  await expect(summary).toContainText('$0.00')
  amount = '13'
  await page.reload()
  await pool.connect()
  await expect(summary).toContainText('$3.00')
})

test('returns to the referring pool page after reloading in a fresh tab', async ({
  page,
}) => {
  const previousPage = '/polygon/pool?tab=v2'
  await page.goto(previousPage)
  const newTab = page.waitForEvent('popup', { timeout: 60_000 })
  await page.evaluate(() => {
    window.open('/polygon/pool/v2/add', '_blank')
  })
  const positionPage = await newTab
  await positionPage.reload()

  await positionPage
    .getByRole('button', { name: '← Back', exact: true })
    .click()
  await expect(positionPage).toHaveURL(previousPage)
})

test('opens V4 from Create Pool and switches position types on the same chain', async ({
  page,
  mocks,
}) => {
  mockExplorePools(mocks)
  mocks.add((request) => {
    if (
      request.method !== 'GET' ||
      new URL(request.url).pathname !== `/price/v1/${EvmChainId.ROBINHOOD}`
    )
      return

    return request.headers.get('accept')?.includes('application/octet-stream')
      ? new Response(new Uint8Array(), {
          headers: {
            'Content-Type': 'application/octet-stream',
            'Last-Updated': '0',
          },
        })
      : Response.json({})
  })
  await page.goto('/robinhood/explore/pools')
  await page.getByRole('button', { name: 'Create Pool', exact: true }).click()
  await page.getByRole('menuitem', { name: /^V4 Pool/ }).click()
  await expect(page).toHaveURL('/robinhood/pool/v4/add')
  const selector = page.getByRole('combobox', { name: 'Position type' })
  await expect(selector).toHaveText('V4')
  await expect(
    page.getByRole('button', { name: 'Select token 1' }),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Select token 2' }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Continue' })).toBeDisabled()

  const hookAddress = page.getByRole('textbox', {
    name: 'Hook contract address',
  })
  await expect(hookAddress).toBeEmpty()
  await hookAddress.fill('0x123')
  await expect(hookAddress).toHaveAttribute('aria-invalid', 'true')
  await hookAddress.clear()
  await expect(hookAddress).toHaveAttribute('aria-invalid', 'false')

  for (const version of ['V2', 'V3', 'V4']) {
    await selector.click()
    await page.getByRole('option', { name: version, exact: true }).click()
    await expect(page).toHaveURL(
      `/robinhood/pool/${version.toLowerCase()}/add`,
      {
        timeout: 60_000,
      },
    )
    await expect(selector).toHaveText(version)
  }

  await page.goBack()
  await expect(page).toHaveURL('/robinhood/pool/v3/add')
  await expect(selector).toHaveText('V3')
})

test('filters V4 positions and reviews fee claims from My Positions and management', async ({
  page,
  fork,
  mocks,
}) => {
  mockV4Positions(mocks)
  const { poolId, openId, closedId } = v4PositionsFixture
  const claimReview = page.getByRole('dialog', {
    name: 'Claim V4 Fees',
    exact: true,
  })

  async function checkClaimAmounts(): Promise<void> {
    await expect(claimReview.getByText('0.125', { exact: true })).toBeVisible()
    await expect(claimReview.getByText('2.5', { exact: true })).toBeVisible()
    await expect(claimReview.getByText('TV4', { exact: true })).toBeVisible()
  }

  await page.goto('/robinhood/pool')

  const selector = page.getByRole('combobox', { name: 'Select a protocol' })
  await selector.click()
  await page.getByRole('option', { name: 'SushiSwap V4', exact: true }).click()
  await expect(selector).toHaveText('SushiSwap V4')
  await new PoolPage(page, EvmChainId.ROBINHOOD, fork).connect()

  const openPosition = page.getByRole('link').filter({ hasText: `#${openId}` })
  const closedPosition = page
    .getByRole('link')
    .filter({ hasText: `#${closedId}` })
  await expect(openPosition).toBeVisible()
  await expect(closedPosition).toBeHidden()

  const hideClosed = page.getByRole('switch', { name: 'Hide closed' })
  await hideClosed.click()
  await expect(closedPosition).toBeVisible()
  await hideClosed.click()
  await expect(closedPosition).toBeHidden()

  await openPosition.click()
  await expect(page).toHaveURL(
    `/robinhood/pool/v4/${poolId}/${openId}?from=positions`,
  )
  await expect(
    page.getByRole('heading', { name: 'Manage Position' }),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Remove Liquidity', exact: true }),
  ).toBeEnabled()
  await page.getByRole('button', { name: 'Claim Fees', exact: true }).click()
  await checkClaimAmounts()
  await expect(
    claimReview.getByRole('button', { name: 'Remove Liquidity' }),
  ).toHaveCount(0)
  await claimReview.getByRole('button', { name: 'Close' }).click()

  await page.getByRole('link', { name: '← Back', exact: true }).click()
  await expect(page).toHaveURL('/robinhood/pool?tab=v4')
  await expect(selector).toHaveText('SushiSwap V4')
  await expect(openPosition).toBeVisible()

  await page.getByRole('button', { name: 'Claim Fees', exact: true }).click()
  const claimableFees = page.getByRole('dialog', { name: 'Claimable Fees (1)' })
  const switchNetwork = claimableFees.getByRole('button', {
    name: 'Switch Network',
    exact: true,
  })
  const claim = claimableFees.getByRole('button', {
    name: 'Claim Fees',
    exact: true,
  })
  await expect(switchNetwork.or(claim)).toBeVisible()
  if (await switchNetwork.isVisible()) await switchNetwork.click()
  await claim.click()
  await checkClaimAmounts()
})

// Tests will only work for polygon atm
test.describe('V3', () => {
  test.skip(!isSushiSwapV3ChainId(chainId))
  test('shows position price history for each period in either pair direction', async ({
    page,
    fork,
    mocks,
  }) => {
    const tokenId = await seedV3Position(fork)
    const pool = new PoolPage(page, chainId, fork)
    await pool.mockPoolApi(
      mocks,
      NATIVE_TOKEN.wrap(),
      fork.token,
      SushiSwapV3FeeAmount.HIGH,
      'SUSHISWAP_V3',
    )
    await pool.goToV3Position(fork.token, tokenId)

    const controls = page.getByRole('group', {
      name: 'Price history timeframe',
    })
    const units = `${fork.token.symbol} per ${NATIVE_TOKEN.symbol}`
    const nativeFirst = NATIVE_TOKEN.wrap().sortsBefore(fork.token)
    for (const period of ['1D', '1W', '1M', '1Y', 'ALL']) {
      const button = controls.getByRole('button', { name: period, exact: true })
      await button.click()
      await expect(button).toHaveAttribute('aria-pressed', 'true')
      const chart = page.getByRole('img', {
        name: `Pool price history in ${units}, ${period === 'ALL' ? 'all time' : period}`,
        exact: true,
      })
      await expect(chart.locator('canvas')).toBeVisible()
      await expect(chart).toHaveAccessibleDescription(
        new RegExp(nativeFirst ? 'from 1 to 4 ' : 'from 0\\.25 to 1 '),
      )
    }

    await page.getByTitle('Invert price', { exact: true }).click()
    const inverted = page.getByRole('img', {
      name: `Pool price history in ${NATIVE_TOKEN.symbol} per ${fork.token.symbol}, all time`,
      exact: true,
    })
    await expect(inverted.locator('canvas')).toBeVisible()
    await expect(inverted).toHaveAccessibleDescription(
      new RegExp(nativeFirst ? 'from 0\\.25 to 1 ' : 'from 1 to 4 '),
    )
  })

  test('Create pool, add a single-sided position and remove the original position', async ({
    page,
    fork,
    mocks,
  }) => {
    test.setTimeout(240_000)
    const FAKE_TOKEN = fork.token
    const url = `/${chainId}/pool/v3/add`
    const poolPage = new PoolPage(page, chainId, fork)

    await poolPage.mockPoolApi(
      mocks,
      poolPage.nativeToken.wrap(),
      FAKE_TOKEN,
      SushiSwapV3FeeAmount.HIGH,
      'SUSHISWAP_V3',
    )

    await poolPage.goTo(url)
    await poolPage.connect()

    const created = await poolPage.createV3Pool({
      token0: NATIVE_TOKEN,
      token1: FAKE_TOKEN,
      startPrice: '0.5',
      minPrice: '0.1',
      maxPrice: '0.9',
      amount: '0.0001',
      amountBelongsToToken0: false,
    })

    const positionId = mintedPosition(created)
    expect(await positionLiquidity(fork, positionId)).toBeGreaterThan(0n)
    await page.reload()
    await poolPage.connect()
    const added = await poolPage.addLiquidityV3({
      token0: NATIVE_TOKEN,
      token1: FAKE_TOKEN,
      minPrice: '0.2',
      maxPrice: '0.4',
      amount: '0.0001',
      amountBelongsToToken0: false,
    })

    const addedId = mintedPosition(added)
    expect(await positionLiquidity(fork, addedId)).toBeGreaterThan(0n)

    async function openDepositDialog(): Promise<void> {
      await poolPage.goToV3Position(FAKE_TOKEN, addedId)
      await poolPage.connect()
      await page
        .getByRole('button', { name: 'Add Liquidity', exact: true })
        .click()
    }

    const notOwnerWarning = page.getByText(
      'You are not the owner of this LP position',
    )
    await openDepositDialog()
    // Wait for both the position and owner reads before checking the warning.
    await expect(
      page.getByText('Your position will not earn fees'),
    ).toBeVisible()
    await expect(
      page.locator('[testdata-id=add-liquidity-token0-input]'),
    ).toBeVisible()
    await expect(notOwnerWarning).toBeHidden()

    const newOwner = '0x52908400098527886E0F7030069857D2E4169EE7'
    await transferPosition(fork, addedId, newOwner)
    await openDepositDialog()
    await expect(notOwnerWarning).toContainText(newOwner)

    await poolPage.removeLiquidityV3(FAKE_TOKEN, positionId)
    expect(await positionLiquidity(fork, positionId)).toBe(0n)
  })
})

test.describe('V2', () => {
  test.skip(!isSushiSwapV2ChainId(chainId))

  test('starts a fresh deposit when reopened from Explore Pools', async ({
    page,
    mocks,
  }) => {
    const explorePools = '/polygon/explore/pools'
    const createPool = page.getByRole('button', { name: 'Create Pool' })
    const v2Pool = page.getByRole('menuitem', { name: /^V2 Pool/ })
    const continueButton = page.getByRole('button', {
      name: 'Continue',
      exact: true,
    })
    const deposit = page.locator('[testdata-id=add-liquidity-token0-input]')

    mockExplorePools(mocks)

    await page.goto(explorePools)
    await expect(page.getByText('0 Pools', { exact: true })).toBeVisible()
    await createPool.click()
    await v2Pool.click()
    await continueButton.click()
    await deposit.fill('0.25')
    await expect(deposit).toHaveValue('0.25')

    await page.getByRole('button', { name: '← Back', exact: true }).click()
    await expect(page).toHaveURL(explorePools)
    await createPool.click()
    await v2Pool.click()
    await expect(
      page.getByRole('region', { name: 'Select token pair' }),
    ).toBeVisible()
    await continueButton.click()
    await expect(deposit).toHaveValue('')
  })

  test('Create, add & remove', async ({ page, fork, mocks }) => {
    test.setTimeout(240_000)
    const FAKE_TOKEN = fork.token
    const poolPage = new PoolPage(page, chainId, fork)

    const url = `/${chainId}/pool/v2/add`

    await poolPage.mockPoolApi(
      mocks,
      poolPage.nativeToken.wrap(),
      FAKE_TOKEN,
      Fee.DEFAULT,
      'SUSHISWAP_V2',
    )

    await poolPage.goTo(url)
    await poolPage.connect()

    await poolPage.createV2Pool({
      token0: NATIVE_TOKEN,
      token1: FAKE_TOKEN,
      amount0: '1',
      amount1: '1',
    })

    const originalLp = await lpBalance(fork)
    expect(originalLp).toBeGreaterThan(0n)
    await page.reload()
    await poolPage.connect()
    await poolPage.addLiquidityV2({
      token0: NATIVE_TOKEN,
      token1: FAKE_TOKEN,
      amount0: '10',
      amount1: '10',
    })

    expect(await lpBalance(fork)).toBeGreaterThan(originalLp)
    await poolPage.removeLiquidityV2(FAKE_TOKEN)
    expect(await lpBalance(fork)).toBe(0n)
  })
})

for (const version of ['V2', 'V3'] as const) {
  test(`${version} removes a preseeded position independently`, async ({
    page,
    fork,
    mocks,
  }) => {
    const tokenId = version === 'V3' ? await seedV3Position(fork) : undefined
    if (version === 'V2') await seedV2Pool(fork)
    const pool = new PoolPage(page, chainId, fork)
    await pool.mockPoolApi(
      mocks,
      NATIVE_TOKEN.wrap(),
      fork.token,
      version === 'V3' ? SushiSwapV3FeeAmount.HIGH : Fee.DEFAULT,
      version === 'V3' ? 'SUSHISWAP_V3' : 'SUSHISWAP_V2',
    )
    if (tokenId !== undefined) {
      await pool.removeLiquidityV3(fork.token, tokenId)
      expect(await positionLiquidity(fork, tokenId)).toBe(0n)
      await expect(
        page
          .getByRole('status')
          .filter({ hasText: 'This position is closed.' }),
      ).toBeVisible({ timeout: transactionTimeout })
      await expect(
        page.getByRole('group', { name: 'Price history timeframe' }),
      ).toHaveCount(0)
    } else {
      await pool.removeLiquidityV2(fork.token)
      expect(await lpBalance(fork)).toBe(0n)
    }
  })
}

for (const version of ['V2', 'V3'] as const) {
  test(`${version} adds to a preseeded pool independently`, async ({
    page,
    fork,
    mocks,
  }) => {
    if (version === 'V3') await seedV3Position(fork)
    else await seedV2Pool(fork)
    const pool = new PoolPage(page, chainId, fork)
    await pool.mockPoolApi(
      mocks,
      NATIVE_TOKEN.wrap(),
      fork.token,
      version === 'V3' ? SushiSwapV3FeeAmount.HIGH : Fee.DEFAULT,
      version === 'V3' ? 'SUSHISWAP_V3' : 'SUSHISWAP_V2',
    )
    await page.goto(`/polygon/pool/${version.toLowerCase()}/add`)
    await pool.connect()
    if (version === 'V3') {
      const receipt = await pool.addLiquidityV3({
        token0: NATIVE_TOKEN,
        token1: fork.token,
        minPrice: '0.5',
        maxPrice: '2',
        amount: '0.0001',
        amountBelongsToToken0: false,
      })
      expect(
        await positionLiquidity(fork, mintedPosition(receipt)),
      ).toBeGreaterThan(0n)
    } else {
      const before = await lpBalance(fork)
      await pool.addLiquidityV2({
        token0: NATIVE_TOKEN,
        token1: fork.token,
        amount0: '0.1',
        amount1: '0.1',
      })
      expect(await lpBalance(fork)).toBeGreaterThan(before)
    }
  })
}
