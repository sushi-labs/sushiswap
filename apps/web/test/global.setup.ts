import type { FullConfig } from '@playwright/test'
import { startProxy } from '@viem/anvil'
import { assertAnvilVersion } from './anvil'
import { getAnvilPort, getForkOptions } from './constants'

export default async function globalSetup(
  config: FullConfig,
): Promise<() => Promise<void>> {
  const baseURL = config.projects[0]?.use.baseURL
  if (!baseURL) throw new Error('The fork suite needs a Playwright baseURL')

  // Next records the test-only CSP header at build time along with the public
  // env flags. Probe the sitemap before opening a browser or starting Anvil.
  const response = await fetch(new URL('/sitemap-index.xml', baseURL), {
    redirect: 'manual',
    signal: AbortSignal.timeout(10_000),
  })
  if (
    !response.ok ||
    !response.headers.has('Content-Security-Policy-Report-Only')
  ) {
    throw new Error(
      'The Playwright server needs a test app build. Run NEXT_PUBLIC_APP_ENV=test NEXT_PUBLIC_CHAIN_ID=137 pnpm --filter web build before running the fork suite.',
    )
  }

  assertAnvilVersion()
  const shutdown = await startProxy({
    host: '127.0.0.1',
    port: getAnvilPort(),
    options: { ...getForkOptions(), startTimeout: 120_000 },
  })
  // Playwright calls the returned teardown on success and failure.
  return shutdown
}
