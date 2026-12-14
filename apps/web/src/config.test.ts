import { ChainId, isChainId } from 'sushi'
import { expect, test } from 'vitest'
import {
  isTokenExplorerChainId,
  POOL_SUPPORTED_NETWORKS,
  SUPPORTED_NETWORKS,
} from './config'

test('network selectors only include chains supported by the SDK', () => {
  expect(
    [...SUPPORTED_NETWORKS, ...POOL_SUPPORTED_NETWORKS].every(isChainId),
  ).toBe(true)
})

test('network selectors exclude Aptos', () => {
  expect(SUPPORTED_NETWORKS).not.toContain(ChainId.APTOS)
  expect(POOL_SUPPORTED_NETWORKS).not.toContain(ChainId.APTOS)
})

test('Mantle supports swaps and token exploration without pools', () => {
  expect(SUPPORTED_NETWORKS).toContain(ChainId.MANTLE)
  expect(isTokenExplorerChainId(ChainId.MANTLE)).toBe(true)
  expect(POOL_SUPPORTED_NETWORKS).not.toContain(ChainId.MANTLE)
})
