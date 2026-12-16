import {
  getTerminalCandles,
  getTerminalHolders,
  getTerminalHook,
  getTerminalTrades,
  type TerminalCandles,
  type TerminalHolders,
  type TerminalHook,
  type TerminalTrades,
} from '@sushiswap/graph-client/data-api'
import { isAddress, isHash } from 'viem'
import { z } from 'zod'
import { arity } from './rate-expression'

const cursorUpdate = z.object({ streamCursor: z.string() })
const integer = z.string().regex(/^-?\d+$/)
const rateProgram = z
  .array(
    z.object({
      op: z.custom<keyof typeof arity>(
        (op) => typeof op === 'string' && Object.hasOwn(arity, op),
      ),
      args: z.array(z.int()).max(3),
      value: integer.nullable(),
    }),
  )
  .max(64)
const hookUpdate = cursorUpdate.extend({
  swapFee: z
    .object({
      lastRate: z.int().min(0).max(1_000_000),
      nextRate: z
        .object({ zeroForOne: rateProgram, oneForZero: rateProgram })
        .nullable(),
    })
    .nullable(),
  charge: z
    .object({ currency: z.string().refine(isAddress), rate: rateProgram })
    .nullable(),
})

const trade = z.object({
  blockNumber: integer,
  logIndex: z.number().int(),
  timestamp: z.number().int(),
  amount0: integer,
  amount1: integer,
  price0Usd: z.number().nullable(),
  price1Usd: z.number().nullable(),
  amountUsd: z.number().nullable(),
  transactionHash: z.string().refine(isHash),
  transactionSender: z.string().refine(isAddress).nullable(),
})
const tradeUpdate = cursorUpdate.extend({
  inserted: z.array(trade),
  corrected: z.array(trade),
})
export type TradeUpdate = z.infer<typeof tradeUpdate>

const candle = z.object({
  timestamp: z.number(),
  open: z.number(),
  high: z.number(),
  low: z.number(),
  close: z.number(),
  volumeUsd: z.number(),
})
const candleUpdate = cursorUpdate.extend({
  deleted: z.array(z.number()),
  candles: z.array(candle),
})

const digits = z.string().regex(/^\d+$/)
const holdersUpdate = cursorUpdate
  .extend({
    tokenHolders: z.object({
      holderCount: z.number(),
      supply: digits,
      burned: digits,
      top10Balance: digits,
      holders: z.object({
        nodes: z.array(
          z.object({ holder: z.string().refine(isAddress), balance: digits }),
        ),
        hasMore: z.boolean(),
        endCursor: z.string().nullable(),
      }),
    }),
  })
  .transform(({ streamCursor, tokenHolders }) => ({
    ...tokenHolders,
    streamCursor,
  }))

type CandleQuery = Parameters<typeof getTerminalCandles>[0]['input']
const candleIntervals = {
  ONE_SECOND: '1s',
  ONE_MINUTE: '1m',
  FIVE_MINUTES: '5m',
  FIFTEEN_MINUTES: '15m',
  ONE_HOUR: '1h',
  FOUR_HOURS: '4h',
  ONE_DAY: '1d',
} as const satisfies Record<CandleQuery['interval'], string>

type Contracts = {
  hook: {
    input: Parameters<typeof getTerminalHook>[0]
    snapshot: TerminalHook | null
    update: Pick<TerminalHook, 'streamCursor' | 'swapFee' | 'charge'>
  }
  trade: {
    input: Pick<Parameters<typeof getTerminalTrades>[0]['input'], 'pool'>
    snapshot: TerminalTrades
    update: TradeUpdate
  }
  candle: {
    input: Pick<CandleQuery, 'pool' | 'interval' | 'denomination' | 'first'>
    snapshot: TerminalCandles
    update: z.infer<typeof candleUpdate>
  }
  holders: {
    input: Required<
      Pick<
        Parameters<typeof getTerminalHolders>[0]['input'],
        'chainId' | 'token'
      >
    > & { first: number }
    snapshot: TerminalHolders
    update: NonNullable<TerminalHolders>
  }
}

export type StreamKind = keyof Contracts
export type StreamInput<K extends StreamKind> = Contracts[K]['input']
export type StreamSnapshot<K extends StreamKind> = Contracts[K]['snapshot']
export type StreamUpdate<K extends StreamKind> = Contracts[K]['update']

type StreamSource<K extends StreamKind> = {
  path: string
  query: (input: StreamInput<K>) => Record<string, string>
  read: (input: StreamInput<K>) => Promise<StreamSnapshot<K>>
  decode: (payload: unknown) => StreamUpdate<K>
  retryWithoutCursorMs?: number
}

/** Client counterparts to data-api's Terminal stream sources. */
export const terminalStreams: { [K in StreamKind]: StreamSource<K> } = {
  hook: {
    path: 'hooks',
    query: ({ pool }) => ({ pool }),
    read: (input) => getTerminalHook(input),
    decode: (payload) => hookUpdate.parse(payload),
  },
  trade: {
    path: 'trades',
    query: ({ pool }) => ({ pool }),
    read: (input) => getTerminalTrades({ input }),
    decode: (payload) => tradeUpdate.parse(payload),
  },
  candle: {
    path: 'candles',
    query: ({ pool, interval, denomination }) => ({
      pool,
      interval: candleIntervals[interval],
      denomination: denomination ?? 'USD',
    }),
    read: (input) =>
      getTerminalCandles({
        input: { ...input, denomination: input.denomination ?? 'USD' },
      }),
    decode: (payload) => candleUpdate.parse(payload),
  },
  holders: {
    path: 'holders',
    query: ({ chainId, token, first }) => ({
      chainId: String(chainId),
      token,
      first: String(first),
    }),
    read: (input) => getTerminalHolders({ input }),
    decode: (payload) => holdersUpdate.parse(payload),
    // A ledger may not be ready to serve a snapshot yet.
    retryWithoutCursorMs: 30_000,
  },
}
