import { normalizeEvmAddress } from 'sushi/evm'
import { describe, expect, it } from 'vitest'
import { getAgentStorageKey } from './agent-storage-key'

describe('getAgentStorageKey', () => {
  it('keeps the checksummed key that existing agent keys are stored under', () => {
    const address = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266'

    expect(getAgentStorageKey(normalizeEvmAddress(address))).toBe(
      `sushi.perps.agent.${address}`,
    )
  })

  it('keeps the key used while no wallet is connected', () => {
    expect(getAgentStorageKey(undefined)).toBe('sushi.perps.agent.undefined')
  })
})
