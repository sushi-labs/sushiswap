import { type EvmAddress, isEvmAddressEqual } from 'sushi/evm'
import { erc20Abi, type Log, parseEventLogs } from 'viem'

export function isConfirmedTerminalTransfer({
  logs,
  token,
  source,
  recipient,
}: {
  logs: Log[]
  token: EvmAddress
  source: EvmAddress
  recipient: EvmAddress
}): boolean {
  const transfers = parseEventLogs({
    abi: erc20Abi,
    eventName: 'Transfer',
    logs,
  })
  return transfers.some(
    (log) =>
      isEvmAddressEqual(log.address, token) &&
      isEvmAddressEqual(log.args.from, source) &&
      isEvmAddressEqual(log.args.to, recipient) &&
      log.args.value > 0n,
  )
}
