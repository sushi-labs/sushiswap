import {
  BaseError,
  ExecutionRevertedError,
  numberToHex,
  toFunctionSelector,
} from 'viem'
import { expect, it, vi } from 'vitest'
import { readV4HookRegistration } from './v4-hook'

const address = '0x0000000000000000000000000000000000000010'
const manager = '0x0000000000000000000000000000000000000020'

it('checks code and reads the registration as the pool manager', async () => {
  const client = {
    getBytecode: vi.fn().mockResolvedValue('0x6060'),
    call: vi.fn().mockResolvedValue({ data: numberToHex(0x440, { size: 32 }) }),
  }
  await expect(
    readV4HookRegistration(client, address, manager),
  ).resolves.toEqual({ status: 'valid', address, bitmap: 0x440 })
  expect(client.getBytecode).toHaveBeenCalledWith({ address })
  expect(client.call).toHaveBeenCalledWith({
    to: address,
    account: manager,
    data: toFunctionSelector('getHooksRegistrationBitmap()'),
    batch: false,
  })
})

it('reports an address without deployed code', async () => {
  const client = {
    getBytecode: vi.fn().mockResolvedValue(undefined),
    call: vi.fn(),
  }
  await expect(
    readV4HookRegistration(client, address, manager),
  ).resolves.toEqual({ status: 'no-code' })
  expect(client.call).not.toHaveBeenCalled()
})

it.each([
  undefined,
  '0x00',
  numberToHex(0x10000, { size: 32 }),
  numberToHex(0x4000, { size: 32 }),
  numberToHex(0x400, { size: 32 }),
])('rejects an invalid registration response %s', async (data) => {
  const client = {
    getBytecode: vi.fn().mockResolvedValue('0x6060'),
    call: vi.fn().mockResolvedValue({ data }),
  }
  await expect(
    readV4HookRegistration(client, address, manager),
  ).resolves.toEqual({ status: 'invalid-registration' })
})

it('distinguishes a contract revert from RPC failures', async () => {
  const client = {
    getBytecode: vi.fn().mockResolvedValue('0x6060'),
    call: vi.fn(),
  }
  client.call.mockRejectedValueOnce(
    new BaseError('Call failed', { cause: new ExecutionRevertedError({}) }),
  )
  await expect(
    readV4HookRegistration(client, address, manager),
  ).resolves.toEqual({ status: 'invalid-registration' })
  const error = new Error('RPC unavailable')
  client.call.mockRejectedValueOnce(error)
  await expect(readV4HookRegistration(client, address, manager)).rejects.toBe(
    error,
  )
})
