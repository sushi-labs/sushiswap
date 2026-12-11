import { expect, type Locator, type Page, test } from '@playwright/test'
import {
  PRIVY_EVM_CONNECTED_STORAGE_KEY,
  PRIVY_EVM_CONNECTOR_ID,
} from 'src/lib/wallet/privy/privy-evm-connector'
import {
  TEST_PRIVY_ADDRESS,
  TEST_PRIVY_CHAIN_ID_STORAGE_KEY,
  TEST_PRIVY_LAST_REQUEST_CHAIN_ID_STORAGE_KEY,
  TEST_PRIVY_RUNTIME_DELAY_STORAGE_KEY,
} from 'src/lib/wallet/privy/privy-test-constants'
import { EvmNative, evmNativeAddress, USDG } from 'sushi/evm'
import {
  decodeFunctionData,
  encodeFunctionResult,
  erc20Abi,
  type Hex,
  multicall3Abi,
  numberToHex,
  parseEther,
  zeroAddress,
} from 'viem'

const ETHEREUM_CHAIN_ID = 1
const ETHEREUM_SWAP_PATH = '/ethereum/swap'
const ROBINHOOD_CHAIN_ID = 4663
const MANUAL_WITHDRAWAL_RECIPIENT = '0x0000000000000000000000000000000000003333'

async function installRestorablePrivySession(
  page: Page,
  runtimeDelayMs: number,
): Promise<void> {
  await page.addInitScript(
    ({
      address,
      chainIdKey,
      ethereumChainId,
      runtimeDelayKey,
      runtimeDelayMs,
    }) => {
      window.localStorage.setItem('privy:pat', JSON.stringify('test-pat'))
      window.localStorage.setItem(
        'privy:refresh_token',
        JSON.stringify('test-refresh-token'),
      )
      window.localStorage.setItem(chainIdKey, String(ethereumChainId))
      window.localStorage.setItem(runtimeDelayKey, String(runtimeDelayMs))
      window.localStorage.setItem(
        'wagmi.store',
        JSON.stringify({
          state: {
            connections: {
              __type: 'Map',
              value: [
                [
                  'privy',
                  {
                    accounts: [address],
                    connector: { id: `io.privy.wallet.${address}` },
                  },
                ],
              ],
            },
          },
        }),
      )
    },
    {
      address: TEST_PRIVY_ADDRESS,
      chainIdKey: TEST_PRIVY_CHAIN_ID_STORAGE_KEY,
      ethereumChainId: ETHEREUM_CHAIN_ID,
      runtimeDelayKey: TEST_PRIVY_RUNTIME_DELAY_STORAGE_KEY,
      runtimeDelayMs,
    },
  )
}

async function waitForPrivyConnection(page: Page): Promise<void> {
  await expect(page.getByRole('button', { name: '0xf39F...2266' })).toBeVisible(
    { timeout: 20_000 },
  )
}

async function installTerminalPrivySession(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.localStorage.setItem('privy:pat', JSON.stringify('test-pat'))
    window.localStorage.setItem(
      'privy:refresh_token',
      JSON.stringify('test-refresh-token'),
    )
  })
}

function mockUsdgBalanceCall(
  data: Hex,
  getBalance: (address: string) => bigint,
): Hex {
  const call = decodeFunctionData({ abi: erc20Abi, data })
  if (call.functionName === 'balanceOf') {
    return encodeFunctionResult({
      abi: erc20Abi,
      functionName: 'balanceOf',
      result: getBalance(call.args[0]),
    })
  }
  if (call.functionName === 'decimals') {
    return encodeFunctionResult({
      abi: erc20Abi,
      functionName: 'decimals',
      result: USDG[ROBINHOOD_CHAIN_ID].decimals,
    })
  }
  throw new Error(`Unexpected USDG call: ${call.functionName}`)
}

function mockMulticallBalances(
  data: Hex,
  getBalance: (address: string) => bigint,
  getUsdgBalance?: (address: string) => bigint,
): Hex {
  const multicall = decodeFunctionData({ abi: multicall3Abi, data })
  if (multicall.functionName !== 'aggregate3') {
    throw new Error('Expected a Multicall3 aggregate balance request')
  }

  return encodeFunctionResult({
    abi: multicall3Abi,
    functionName: 'aggregate3',
    result: multicall.args[0].map(({ target, callData }) => {
      if (
        getUsdgBalance &&
        target.toLowerCase() === USDG[ROBINHOOD_CHAIN_ID].address.toLowerCase()
      ) {
        return {
          success: true,
          returnData: mockUsdgBalanceCall(callData, getUsdgBalance),
        }
      }
      const call = decodeFunctionData({ abi: multicall3Abi, data: callData })
      if (call.functionName !== 'getEthBalance') {
        return { success: false, returnData: '0x' as const }
      }
      return {
        success: true,
        returnData: encodeFunctionResult({
          abi: multicall3Abi,
          functionName: 'getEthBalance',
          result: getBalance(call.args[0]),
        }),
      }
    }),
  })
}

async function mockRobinhoodBalances(
  page: Page,
  getBalance: (address: string) => bigint,
  getUsdgBalance?: (address: string) => bigint,
): Promise<void> {
  await page.route(/127\.0\.0\.1:\d+\/\?chainId=4663/, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback()
      return
    }
    const { id, method, params } = route.request().postDataJSON()
    let result: Hex
    switch (method) {
      case 'eth_call':
        result =
          getUsdgBalance &&
          params[0].to.toLowerCase() ===
            USDG[ROBINHOOD_CHAIN_ID].address.toLowerCase()
            ? mockUsdgBalanceCall(params[0].data, getUsdgBalance)
            : mockMulticallBalances(params[0].data, getBalance, getUsdgBalance)
        break
      case 'eth_getBalance':
        result = numberToHex(getBalance(params[0]))
        break
      case 'eth_chainId':
        result = numberToHex(ROBINHOOD_CHAIN_ID)
        break
      default:
        throw new Error(`Unexpected RPC method: ${method}`)
    }
    await route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: { jsonrpc: '2.0', id, result },
    })
  })
}

test('shows restoration state until the Privy wallet reconnects', async ({
  page,
}) => {
  await installRestorablePrivySession(page, 10_000)

  await page.goto(ETHEREUM_SWAP_PATH, {
    waitUntil: 'domcontentloaded',
  })

  await expect(page.getByText('Checking Wallet')).toBeVisible()
  await waitForPrivyConnection(page)
  await expect(page.getByText('Checking Wallet')).toBeHidden()
})

test('finishes connecting after a Privy OAuth redirect', async ({ page }) => {
  await page.addInitScript(
    ({ connectedStorageKey, connectorId }) => {
      window.localStorage.setItem(`wagmi.${connectedStorageKey}`, 'true')
      window.localStorage.setItem(
        'wagmi.recentConnectorId',
        JSON.stringify(connectorId),
      )
    },
    {
      connectedStorageKey: PRIVY_EVM_CONNECTED_STORAGE_KEY,
      connectorId: PRIVY_EVM_CONNECTOR_ID,
    },
  )

  await page.goto(
    `${ETHEREUM_SWAP_PATH}?privy_oauth_state=test-state&privy_oauth_provider=twitter&privy_oauth_code=test-code`,
  )

  await waitForPrivyConnection(page)
})

test('switches Privy’s backing provider from Ethereum to Robinhood', async ({
  page,
}) => {
  await installRestorablePrivySession(page, 0)
  await page.goto(ETHEREUM_SWAP_PATH)
  await waitForPrivyConnection(page)

  await page.locator('[testdata-id=network-selector-button]').click()
  await page
    .locator(`[testdata-id=network-selector-${ROBINHOOD_CHAIN_ID}]`)
    .click()

  await expect(page).toHaveURL(/\/robinhood\/swap(?:[/?#]|$)/)
  await expect
    .poll(() =>
      page.evaluate(
        (key) => window.localStorage.getItem(key),
        TEST_PRIVY_CHAIN_ID_STORAGE_KEY,
      ),
    )
    .toBe(String(ROBINHOOD_CHAIN_ID))
  await expect
    .poll(() =>
      page.evaluate(
        (key) => window.localStorage.getItem(key),
        TEST_PRIVY_LAST_REQUEST_CHAIN_ID_STORAGE_KEY,
      ),
    )
    .toBe(String(ROBINHOOD_CHAIN_ID))
  await expect(
    page.getByRole('button', { name: 'Robinhood Chain' }),
  ).toBeVisible()
})

async function openTerminalWithdrawal(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Terminal wallet options' }).click()
  const portfolio = page.getByRole('dialog', {
    name: 'Terminal wallet',
    exact: true,
  })
  await portfolio.getByRole('button', { name: 'Withdraw', exact: true }).click()
  return page.getByRole('dialog', {
    name: 'Withdraw from your terminal wallet',
  })
}

test('reopens a dismissed terminal deposit and accepts a manual withdrawal recipient', async ({
  page,
}) => {
  await installTerminalPrivySession(page)
  await mockRobinhoodBalances(page, () => 0n)
  await page.route('**/api/graphql', async (route) => {
    const query = route.request().postData()
    if (query?.includes('query TokenListBalances')) {
      await route.fulfill({
        headers: { 'Access-Control-Allow-Origin': '*' },
        json: { data: { tokenListBalances: [] } },
      })
      return
    }
    if (!query?.includes('query PortfolioWallet')) {
      await route.fallback()
      return
    }
    await route.fulfill({
      json: {
        data: {
          portfolioWallet: { tokens: [], status: 'SUCCESS', totalUSD: 0 },
        },
      },
    })
  })

  await page.goto('/robinhood/terminal/portfolio', {
    waitUntil: 'domcontentloaded',
    timeout: 100_000,
  })
  const deposit = page.getByRole('dialog', {
    name: 'Deposit to your terminal wallet',
  })
  await expect(deposit).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(deposit).toBeHidden()

  await page.reload()
  await expect(
    page.getByRole('button', { name: 'Terminal wallet options' }),
  ).toBeVisible()
  await expect(deposit).toBeHidden()
  await page.getByRole('button', { name: 'Deposit', exact: true }).click()
  await expect(deposit).toBeVisible()
  await expect(
    deposit.getByRole('button', { name: 'Copy address' }),
  ).toBeVisible()
  await expect(deposit).toContainText(
    'Connect a wallet to deposit directly into Terminal.',
  )
  const connect = deposit.getByRole('button', {
    name: 'Connect Wallet',
    exact: true,
  })
  await expect(connect).toHaveAttribute('aria-expanded', 'false')
  await connect.click()
  await expect(connect).toHaveAttribute('aria-expanded', 'true')
  await expect(
    deposit.getByRole('button', { name: /WalletConnect/ }),
  ).toBeVisible()
  await expect(
    deposit.getByRole('button', { name: /Continue with email|Log in with X/i }),
  ).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(deposit).toBeHidden()

  const withdrawal = await openTerminalWithdrawal(page)
  const recipient = withdrawal.getByLabel('Recipient address')
  await expect(recipient).toHaveValue('')
  await recipient.fill(MANUAL_WITHDRAWAL_RECIPIENT)
  await expect(recipient).toHaveValue(MANUAL_WITHDRAWAL_RECIPIENT)
})

test('uses separate Privy and external wallet balances for terminal withdrawals and deposits', async ({
  page,
}) => {
  const fundingAddress = '0x0000000000000000000000000000000000000002'
  const native = EvmNative.fromChainId(ROBINHOOD_CHAIN_ID)
  const chainHex = numberToHex(ROBINHOOD_CHAIN_ID)
  let privyBalanceUsd = 50
  const getBalance = (address: string) =>
    parseEther(address.toLowerCase() === fundingAddress ? '2' : '0.25')

  await page.addInitScript(
    ({ fundingAddress, chainHex }) => {
      window.localStorage.setItem('privy:pat', JSON.stringify('test-pat'))
      window.localStorage.setItem(
        'privy:refresh_token',
        JSON.stringify('test-refresh-token'),
      )
      let fundingAuthorized = false
      const fundingWallet = {
        info: {
          uuid: '6101a577-133b-4f47-b35a-4f4a7603fd06',
          name: 'Funding Wallet',
          rdns: 'test.funding',
          icon: 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=',
        },
        provider: {
          async request({ method }: { method: string }) {
            if (method === 'eth_accounts') {
              return fundingAuthorized ? [fundingAddress] : []
            }
            if (method === 'eth_requestAccounts') {
              fundingAuthorized = true
              return [fundingAddress]
            }
            if (method === 'eth_chainId') return chainHex
            if (
              method === 'eth_sendTransaction' ||
              method === 'wallet_sendTransaction'
            ) {
              throw Object.assign(new Error('User rejected the request'), {
                code: 4001,
              })
            }
            throw new Error(`Unexpected funding wallet request: ${method}`)
          },
          on() {},
          removeListener() {},
        },
      }
      window.addEventListener('eip6963:requestProvider', () => {
        window.dispatchEvent(
          new CustomEvent('eip6963:announceProvider', {
            detail: fundingWallet,
          }),
        )
      })
    },
    { fundingAddress, chainHex },
  )

  await mockRobinhoodBalances(page, getBalance)
  await page.route('**/api/graphql', async (route) => {
    const query = route.request().postData()
    if (query?.includes('query TokenListBalances')) {
      const request = route.request().postDataJSON()
      const isFundingWallet = request.variables?.account === fundingAddress
      await route.fulfill({
        headers: { 'Access-Control-Allow-Origin': '*' },
        json: {
          data: {
            tokenListBalances: [
              {
                address: evmNativeAddress,
                name: 'Ether',
                symbol: native.symbol,
                decimals: native.decimals,
                balance: parseEther(isFundingWallet ? '2' : '0.25').toString(),
                approved: true,
                approvalStatus: 'APPROVED',
              },
            ],
          },
        },
      })
      return
    }
    if (query?.includes('query PortfolioPositions')) {
      await route.fulfill({
        headers: { 'Access-Control-Allow-Origin': '*' },
        json: {
          data: {
            portfolioLiquidityPositions: {
              totalUSD: 0,
              v2Positions: [],
              v3Positions: [],
            },
          },
        },
      })
      return
    }
    if (!query?.includes('PortfolioWallet')) {
      await route.fallback()
      return
    }
    const request = route.request().postDataJSON()
    const isFundingWallet = request.variables?.evmAddress === fundingAddress
    const totalUSD = isFundingWallet ? 400 : privyBalanceUsd
    await route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: {
        data: {
          portfolioWallet: {
            status: 'SUCCESS',
            totalUSD,
            amountUSD24Change: 0,
            percentageChange24h: 0,
            tokens: [
              {
                id: `4663:${evmNativeAddress}`,
                chainId: ROBINHOOD_CHAIN_ID,
                address: evmNativeAddress,
                name: 'Ether',
                symbol: native.symbol,
                decimals: native.decimals,
                balance: parseEther(isFundingWallet ? '2' : '0.25').toString(),
                amountUSD: totalUSD,
                amountUSD24Change: 0,
                price24hChange: 0,
              },
            ],
          },
        },
      },
    })
  })
  await page.route(/\/price\/v1\/4663\?/, async (route) => {
    const binaryPrices = Buffer.alloc(24)
    Buffer.from(native.wrap().address.slice(2), 'hex').copy(binaryPrices)
    binaryPrices.writeFloatLE(200, 20)
    await route.fulfill({
      body: binaryPrices,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/octet-stream',
      },
    })
  })

  await page.goto('/robinhood/terminal/portfolio', {
    waitUntil: 'domcontentloaded',
    timeout: 100_000,
  })
  const wallet = page.getByRole('button', { name: 'Terminal wallet options' })
  await expect(wallet).toContainText('$50.00')
  privyBalanceUsd = 60
  const refresh = page.waitForResponse((response) =>
    Boolean(response.request().postData()?.includes('query TokenListBalances')),
  )
  await wallet.click()
  await refresh
  await expect(wallet).toContainText('$50.00')
  const portfolio = page.getByRole('dialog', {
    name: 'Terminal wallet',
    exact: true,
  })
  const signOut = portfolio.getByRole('button', {
    name: 'Sign out of Privy',
    exact: true,
  })
  const signOutTooltip = page.getByRole('tooltip', {
    name: 'Sign out of Privy',
    exact: true,
  })
  await expect(portfolio).toBeFocused()
  await expect(signOutTooltip).toBeHidden()
  await page.keyboard.press('Tab')
  await expect(signOut).toBeFocused()
  await expect(signOutTooltip).toBeVisible()
  await expect(
    portfolio.getByRole('textbox', { name: 'Search tokens' }),
  ).toBeVisible()
  await expect(portfolio.getByText('0.25 ETH', { exact: true })).toBeVisible()
  await expect(portfolio.getByRole('button', { name: 'Send ETH' })).toHaveCount(
    0,
  )
  const positionsRequest = page.waitForRequest((request) =>
    Boolean(request.postData()?.includes('query PortfolioPositions')),
  )
  await portfolio.getByRole('tab', { name: 'Positions' }).click()
  expect(
    (await positionsRequest).postDataJSON().variables.id.toLowerCase(),
  ).toBe(TEST_PRIVY_ADDRESS)
  await expect(portfolio.getByText('No positions found.')).toBeVisible()
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Deposit', exact: true }).click()
  const dialog = page.getByRole('dialog', {
    name: 'Deposit to your terminal wallet',
  })
  await expect(dialog).toContainText('Robinhood Chain')
  await dialog
    .getByRole('button', { name: 'Connect Wallet', exact: true })
    .click()
  await dialog.getByRole('button', { name: /Funding Wallet/ }).click()
  await expect(dialog).toContainText('Funding Wallet')
  await expect(
    dialog.getByRole('button', { name: 'Use maximum ETH' }),
  ).toContainText('2.00')
  const amount = dialog.getByLabel('Deposit amount')
  await amount.fill('1')
  await expect(dialog).toContainText(/\$\s*200\.00/)
  await dialog.getByRole('button', { name: 'Deposit', exact: true }).click()
  await expect(
    page.locator('.Toastify').getByText('Deposit was declined in your wallet.'),
  ).toBeVisible()
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()

  const withdrawal = await openTerminalWithdrawal(page)
  const recipient = withdrawal.getByLabel('Recipient address')
  const submit = withdrawal.getByRole('button', {
    name: 'Withdraw',
    exact: true,
  })
  await expect(recipient).toHaveValue(fundingAddress)
  await expect(
    withdrawal.getByRole('button', { name: 'Use maximum ETH' }),
  ).toContainText('0.25')
  await withdrawal.getByLabel('Withdraw amount').fill('0.1')
  await expect(submit).toBeEnabled()

  for (const invalid of [
    '',
    'not-an-address',
    zeroAddress,
    TEST_PRIVY_ADDRESS,
  ]) {
    await recipient.fill(invalid)
    await expect(submit).toBeDisabled()
  }
  await recipient.fill(MANUAL_WITHDRAWAL_RECIPIENT)
  await expect(submit).toBeEnabled()
})

test('shows and lets users select USDG when Terminal portfolio valuations are rate limited', async ({
  page,
}) => {
  const usdg = USDG[ROBINHOOD_CHAIN_ID]
  const token = {
    address: usdg.address,
    name: usdg.name,
    symbol: usdg.symbol,
    decimals: usdg.decimals,
    approved: true,
    approvalStatus: 'APPROVED',
  }
  await installTerminalPrivySession(page)
  await mockRobinhoodBalances(
    page,
    () => parseEther('0.000383418001232'),
    (address) =>
      address.toLowerCase() === TEST_PRIVY_ADDRESS.toLowerCase()
        ? 1_250_000n
        : 0n,
  )
  await page.route('**/api/graphql', async (route) => {
    const query = route.request().postData()
    const headers = { 'Access-Control-Allow-Origin': '*' }
    if (query?.includes('query PortfolioWallet')) {
      await route.fulfill({
        headers,
        json: {
          data: null,
          errors: [
            {
              message: 'Rate limit exceeded for portfolioWallet',
              path: ['portfolioWallet'],
              extensions: { code: 'TOO_MANY_REQUESTS' },
            },
          ],
        },
      })
    } else if (query?.includes('query TokenListBalances')) {
      await route.fulfill({
        headers,
        json: {
          data: { tokenListBalances: [{ ...token, balance: '2376009' }] },
        },
      })
    } else if (query?.includes('query TokenList(')) {
      await route.fulfill({ headers, json: { data: { tokenList: [token] } } })
    } else {
      await route.fallback()
    }
  })

  const valuation = page.waitForResponse((response) =>
    Boolean(response.request().postData()?.includes('query PortfolioWallet')),
  )
  await page.goto('/robinhood/terminal/portfolio', {
    waitUntil: 'domcontentloaded',
    timeout: 100_000,
  })
  await valuation
  await page.getByRole('button', { name: 'Terminal wallet options' }).click()
  const portfolio = page.getByRole('dialog', {
    name: 'Terminal wallet',
    exact: true,
  })
  await expect(
    portfolio.getByText('Global Dollar', { exact: true }),
  ).toBeVisible()
  await expect(portfolio.getByText('2.38 USDG', { exact: true })).toBeVisible()
  await portfolio.getByRole('button', { name: 'Withdraw', exact: true }).click()

  const withdrawal = page.getByRole('dialog', {
    name: 'Withdraw from your terminal wallet',
  })
  await withdrawal.getByRole('button').filter({ hasText: /^ETH$/ }).click()
  await page
    .getByRole('dialog', { name: 'Select a token' })
    .getByRole('button', { name: 'Select USDG', exact: true })
    .click()
  await withdrawal
    .getByLabel('Recipient address')
    .fill(MANUAL_WITHDRAWAL_RECIPIENT)
  await withdrawal.getByRole('button', { name: 'Use maximum USDG' }).click()
  const amount = withdrawal.getByLabel('Withdraw amount')
  await expect(amount).toHaveValue('1.25')
  const submit = withdrawal.getByRole('button', {
    name: 'Withdraw',
    exact: true,
  })
  await expect(submit).toBeEnabled()

  await amount.fill('1.26')
  await expect(withdrawal.getByText('Insufficient balance.')).toBeVisible()
  await expect(submit).toBeDisabled()

  await amount.fill('1')
  // The test Privy session has no access token, so nothing is broadcast.
  await submit.click()
  await expect(
    page
      .locator('.Toastify')
      .getByText('Sign in to your terminal wallet', { exact: true }),
  ).toBeVisible()
  await expect(withdrawal).toBeVisible()
})
