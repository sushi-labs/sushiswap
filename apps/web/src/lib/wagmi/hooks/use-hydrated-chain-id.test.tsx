/** @vitest-environment jsdom */

import { act, type ReactElement, Suspense } from 'react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { base, mainnet } from 'viem/chains'
import { expect, it, vi } from 'vitest'
import { createConfig, http, WagmiContext } from 'wagmi'
import { useHydratedChainId } from './use-hydrated-chain-id'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

it('updates the Swap link after hydrating with a restored Base chain', async () => {
  const config = createConfig({
    chains: [mainnet, base],
    transports: { [mainnet.id]: http(), [base.id]: http() },
    ssr: true,
    storage: null,
  })
  const hydration = Promise.withResolvers<void>()
  let shouldSuspend = false

  function SwapLink(): ReactElement {
    const chainId = useHydratedChainId()
    if (shouldSuspend) throw hydration.promise

    return (
      <a href={chainId === base.id ? '/base/swap' : '/ethereum/swap'}>Swap</a>
    )
  }

  const page = (
    <WagmiContext.Provider value={config}>
      <Suspense fallback={null}>
        <SwapLink />
      </Suspense>
    </WagmiContext.Provider>
  )
  const container = document.createElement('div')
  container.innerHTML = renderToString(page)
  document.body.append(container)
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
  const onRecoverableError = vi.fn()
  let root: Root | undefined

  try {
    expect(container.querySelector('a')?.getAttribute('href')).toBe(
      '/ethereum/swap',
    )
    shouldSuspend = true
    await act(async () => {
      root = hydrateRoot(container, page, { onRecoverableError })
    })

    await act(async () => {
      config.setState((state) => ({ ...state, chainId: base.id }))
      shouldSuspend = false
      hydration.resolve()
    })

    expect(onRecoverableError).not.toHaveBeenCalled()
    expect(consoleError).not.toHaveBeenCalled()
    expect(container.querySelector('a')?.getAttribute('href')).toBe(
      '/base/swap',
    )
  } finally {
    act(() => root?.unmount())
    container.remove()
    consoleError.mockRestore()
  }
})
