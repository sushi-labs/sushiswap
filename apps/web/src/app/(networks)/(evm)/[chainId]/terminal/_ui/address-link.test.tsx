/** @vitest-environment jsdom */
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { shortenAddress } from 'sushi'
import { getEvmChainById } from 'sushi/evm'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AddressLink } from './address-link'

const { copy } = vi.hoisted(() => ({ copy: vi.fn() }))

vi.mock('@sushiswap/ui', () => ({
  ClipboardController: ({
    children,
  }: {
    children: (payload: {
      isCopied: boolean
      setCopied: (address: string) => void
    }) => React.ReactNode
  }) => children({ isCopied: false, setCopied: copy }),
}))

const address = '0x0000000000000000000000000000000000000001'
const chain = getEvmChainById(1)
let container: HTMLDivElement
let root: ReturnType<typeof createRoot>

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  copy.mockClear()
  container = document.createElement('div')
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  vi.unstubAllGlobals()
})

it('keeps account addresses as explorer links without a copy button', () => {
  act(() => root.render(<AddressLink chainId={1} address={address} />))

  expect(container.querySelector('a')?.href).toBe(chain.getAccountUrl(address))
  expect(container.querySelector('button')).toBeNull()
})

it('links to the token and copies the full address with a separate button', () => {
  act(() =>
    root.render(
      <AddressLink chainId={1} address={address} kind="token" copyable />,
    ),
  )

  const link = container.querySelector('a')
  expect(link?.href).toBe(chain.getTokenUrl(address))
  expect(link?.textContent).toBe(shortenAddress(address))
  expect(link?.querySelector('button')).toBeNull()

  const button = container.querySelector('button')
  expect(button?.getAttribute('aria-label')).toBe('Copy address')
  act(() => button?.click())
  expect(copy).toHaveBeenCalledExactlyOnceWith(address)
})
