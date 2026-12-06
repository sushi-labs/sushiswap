import { afterEach, describe, expect, it, vi } from 'vitest'
import { isSafeAppAvailable } from './safe'

const { getInfo } = vi.hoisted(() => ({ getInfo: vi.fn() }))

vi.mock('../utils/connector', () => ({ getConnectorById: vi.fn() }))
vi.mock('@safe-global/safe-apps-sdk', () => ({
  default: class {
    safe = { getInfo }
  },
}))

afterEach(() => {
  vi.unstubAllGlobals()
  getInfo.mockReset()
})

describe('isSafeAppAvailable', () => {
  it('skips Safe discovery in a standalone browser tab', async () => {
    const topLevelWindow = {
      get parent() {
        return this
      },
    }
    vi.stubGlobal('window', topLevelWindow)

    await expect(isSafeAppAvailable()).resolves.toBe(false)
    expect(getInfo).not.toHaveBeenCalled()
  })

  it('still probes for Safe inside an iframe', async () => {
    vi.stubGlobal('window', { parent: {} })
    getInfo.mockResolvedValue({})

    await expect(isSafeAppAvailable()).resolves.toBe(true)
    expect(getInfo).toHaveBeenCalledOnce()
  })
})
