import { svmAddress } from 'sushi/svm'
import { describe, expect, it } from 'vitest'
import { getPortfolioUserId } from './get-portfolio-user-id'

describe('getPortfolioUserId', () => {
  it('matches EVM checksum variants and separates wallets', () => {
    const address = '0x52908400098527886E0F7030069857D2E4169EE7'
    const id = getPortfolioUserId(address)
    expect(id).toBe(getPortfolioUserId(address.toLowerCase()))
    expect(id).not.toBe(
      getPortfolioUserId('0x0000000000000000000000000000000000000001'),
    )
  })

  it('preserves case in Solana addresses', () => {
    expect(
      getPortfolioUserId(
        svmAddress('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'),
      ),
    ).not.toBe(
      getPortfolioUserId(
        svmAddress('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1V'),
      ),
    )
  })
})
