import { describe, expect, it } from 'vitest'
import { getDisplayAddress } from './get-display-address'

describe('getDisplayAddress', () => {
  it('checksums EVM addresses', () => {
    expect(
      getDisplayAddress('0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266'),
    ).toBe('0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266')
  })

  it.each([
    'Dz93pUVjXuaMnSsPSn7V99V4cUzhKoQdx9ECwZJZiafG',
    'GDMTVHLWJTHSUDMZVVMXXH6VJHA2ZV3HNG5LYNAZ6RTWB7GISM6PGTUV',
  ])('leaves the non-EVM address %s unchanged', (address) => {
    expect(getDisplayAddress(address)).toBe(address)
  })
})
