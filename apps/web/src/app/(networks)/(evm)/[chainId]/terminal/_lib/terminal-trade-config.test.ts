import { getConnection, sendTransaction, writeContract } from '@wagmi/core'
import { EvmChainId } from 'sushi/evm'
import { encodeFunctionData, erc20Abi, http } from 'viem'
import { robinhood } from 'viem/chains'
import { beforeEach, expect, it, vi } from 'vitest'
import { createConfig } from 'wagmi'
import { createTerminalTradeConfig } from './terminal-trade-config'

const { submit } = vi.hoisted(() => ({ submit: vi.fn() }))
vi.mock('src/lib/wagmi/transactions/terminal-transaction-client', () => ({
  sendTerminalTransaction: submit,
}))

const chainId = EvmChainId.ROBINHOOD
const wallet = '0x0000000000000000000000000000000000000001'
const otherWallet = '0x0000000000000000000000000000000000000002'
const token = '0x0000000000000000000000000000000000000003'
const spender = '0x0000000000000000000000000000000000000004'
const hash =
  '0x0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'

const publicConfig = createConfig({
  chains: [robinhood],
  transports: { [chainId]: http() },
  multiInjectedProviderDiscovery: false,
  storage: null,
})
const readClient = publicConfig.getClient({ chainId })

beforeEach(() => {
  submit.mockReset()
  submit.mockResolvedValue(hash)
})

it('routes swap writes and contract approvals through the embedded signer', async () => {
  const config = createTerminalTradeConfig(readClient, chainId, wallet)
  expect(getConnection(config).address).toBe(wallet)

  await expect(
    sendTransaction(config, {
      chainId,
      account: wallet,
      to: spender,
      data: '0x1234',
      gas: 50_000n,
      value: 1n,
    }),
  ).resolves.toBe(hash)
  expect(submit).toHaveBeenLastCalledWith({
    chainId,
    address: wallet,
    transaction: expect.objectContaining({
      to: spender,
      data: '0x1234',
      gas: 50_000n,
      value: 1n,
    }),
  })

  await expect(
    writeContract(config, {
      chainId,
      abi: erc20Abi,
      address: token,
      functionName: 'approve',
      args: [spender, 10n],
    }),
  ).resolves.toBe(hash)
  expect(submit).toHaveBeenLastCalledWith({
    chainId,
    address: wallet,
    transaction: expect.objectContaining({
      to: token,
      data: encodeFunctionData({
        abi: erc20Abi,
        functionName: 'approve',
        args: [spender, 10n],
      }),
    }),
  })
})

it('rejects a write for an external account', async () => {
  const config = createTerminalTradeConfig(readClient, chainId, wallet)
  await expect(
    sendTransaction(config, {
      chainId,
      account: otherWallet,
      to: spender,
    }),
  ).rejects.toThrow(
    'Transaction does not match the Terminal wallet and network',
  )
  expect(submit).not.toHaveBeenCalled()
})

it('requires an embedded wallet even when a write names an account', async () => {
  const config = createTerminalTradeConfig(readClient, chainId, undefined)
  await expect(
    sendTransaction(config, {
      chainId,
      account: otherWallet,
      to: spender,
    }),
  ).rejects.toThrow('Connector not connected')
  expect(submit).not.toHaveBeenCalled()
})
