import { ArrowTopRightOnSquareIcon } from '@heroicons/react/20/solid'
import { Button, Dots, Loader } from '@sushiswap/ui'
import { CheckMarkIcon } from '@sushiswap/ui/icons/check-mark-icon'
import { FailedMarkIcon } from '@sushiswap/ui/icons/failed-mark-icon'
import { type FC, type ReactNode, type RefObject, useMemo } from 'react'
import type { LifiXSwapSupportedChainId } from 'src/config'
import { getDisplayAddress } from 'src/lib/wallet/get-display-address'
import { getChainById, shortenAddress } from 'sushi'
import type { StellarChainId } from 'sushi/stellar'
import {
  type UseLifiXSwapSelectedTradeRouteReturn,
  useLifiXSwap,
  useLifiXSwapSelectedTradeRoute,
} from './xswap-provider'

interface SourceTransactionLinkProps {
  href: string | undefined
  state: 'pending' | 'failed'
  chainName: string
}

function SourceTransactionLink({
  href,
  state,
  chainName,
}: SourceTransactionLinkProps) {
  if (!href) return <>transaction</>

  return (
    <Button asChild size="sm" variant="link">
      <a
        target="_blank"
        rel="noreferrer noopener"
        href={href}
        aria-label={`View ${state} source transaction on ${chainName}`}
      >
        transaction
      </a>
    </Button>
  )
}

interface ConfirmationDialogContent<
  TChainId0 extends LifiXSwapSupportedChainId,
  TChainId1 extends LifiXSwapSupportedChainId,
> {
  txHash?: TxHashFor<TChainId0>
  dstTxHash?: TxHashFor<TChainId1>
  bridgeUrl?: string
  dialogState: { source: StepState; bridge: StepState; dest: StepState }
  routeRef: RefObject<UseLifiXSwapSelectedTradeRouteReturn<
    TChainId0,
    TChainId1
  > | null>
}

export function ConfirmationDialogContent<
  TChainId0 extends LifiXSwapSupportedChainId,
  TChainId1 extends LifiXSwapSupportedChainId,
>({
  txHash,
  bridgeUrl,
  dstTxHash,
  dialogState,
  routeRef,
}: ConfirmationDialogContent<TChainId0, TChainId1>) {
  const {
    state: { chainId0, chainId1, token0, token1, recipient },
  } = useLifiXSwap<TChainId0, TChainId1>()
  const { data: trade } = useLifiXSwapSelectedTradeRoute()

  const swapOnDest =
    trade?.step &&
    [
      trade.step.includedStepsWithoutFees?.[1]?.type,
      trade.step.includedStepsWithoutFees?.[2]?.type,
    ].includes('swap')

  const fromTokenSymbol =
    routeRef?.current?.step?.includedStepsWithoutFees?.[1]?.type === 'swap'
      ? routeRef.current.step.includedStepsWithoutFees[1]?.action?.fromToken
          ?.symbol
      : routeRef?.current?.step?.includedStepsWithoutFees?.[2]?.type === 'swap'
        ? routeRef.current.step.includedStepsWithoutFees[2]?.action?.fromToken
            ?.symbol
        : undefined

  return (
    <CrossChainSwapConfirmationContent
      chainId0={chainId0}
      chainId1={chainId1}
      txHash={txHash}
      dstTxHash={dstTxHash}
      bridgeUrl={bridgeUrl}
      dialogState={dialogState}
      recipient={recipient}
      swapOnDest={Boolean(swapOnDest)}
      amountIn={trade?.amountIn?.toSignificant(6)}
      amountOut={trade?.amountOut?.toSignificant(6)}
      token0Symbol={token0?.symbol}
      token1Symbol={token1?.symbol}
      fromTokenSymbol={fromTokenSymbol}
    />
  )
}

type ConfirmationChainId =
  | LifiXSwapSupportedChainId
  | typeof StellarChainId.STELLAR

/** Shared presentation; provider adapters supply the submitted trade snapshot. */
export function CrossChainSwapConfirmationContent({
  chainId0,
  chainId1,
  txHash,
  dstTxHash,
  bridgeUrl,
  dialogState,
  recipient,
  swapOnDest = false,
  amountIn,
  amountOut,
  token0Symbol,
  token1Symbol,
  fromTokenSymbol,
}: {
  chainId0: ConfirmationChainId
  chainId1: ConfirmationChainId
  txHash?: TxHashFor<ConfirmationChainId>
  dstTxHash?: TxHashFor<ConfirmationChainId>
  bridgeUrl?: string
  dialogState: { source: StepState; bridge: StepState; dest: StepState }
  recipient?: AddressFor<ConfirmationChainId>
  swapOnDest?: boolean
  amountIn?: string
  amountOut?: string
  token0Symbol?: string
  token1Symbol?: string
  fromTokenSymbol?: string
}): ReactNode {
  const [chain0, chain1] = useMemo(
    () => [getChainById(chainId0), getChainById(chainId1)],
    [chainId0, chainId1],
  )

  if (dialogState.source === StepState.Sign) {
    return <>Please sign order with your wallet.</>
  }

  if (dialogState.source === StepState.Pending) {
    return (
      <>
        Waiting for your{' '}
        <SourceTransactionLink
          href={txHash ? chain0.getTransactionUrl(txHash) : undefined}
          state="pending"
          chainName={chain0.name}
        />{' '}
        to be confirmed on {chain0.name}
      </>
    )
  }

  if (dialogState.source === StepState.Failed) {
    return (
      <>
        <span className="text-red">Oops!</span> Your{' '}
        <SourceTransactionLink
          href={txHash ? chain0.getTransactionUrl(txHash) : undefined}
          state="failed"
          chainName={chain0.name}
        />{' '}
        failed
      </>
    )
  }

  if (dialogState.bridge === StepState.Pending) {
    const href =
      bridgeUrl ?? (txHash ? chain0.getTransactionUrl(txHash) : undefined)

    if (!href) {
      return (
        <>
          Bridging <Dots>to the destination chain</Dots>
        </>
      )
    }

    return (
      <>
        Bridging{' '}
        <Button asChild size="sm" variant="link">
          <a
            target="_blank"
            rel="noreferrer noopener"
            href={href}
            aria-label={
              bridgeUrl
                ? 'View bridge transaction'
                : `View source transaction on ${chain0.name}`
            }
            className="flex items-center gap-1"
          >
            <Dots>to the destination chain</Dots>
            <ArrowTopRightOnSquareIcon width={16} height={16} />
          </a>
        </Button>{' '}
      </>
    )
  }

  if (dialogState.dest === StepState.PartialSuccess) {
    return (
      <>
        We {`couldn't`} swap {fromTokenSymbol} into {token1Symbol},{' '}
        {fromTokenSymbol} has been send to{' '}
        {recipient ? (
          <Button asChild size="sm" variant="link">
            <a
              target="_blank"
              rel="noreferrer noopener noreferer"
              href={chain1.getAccountUrl(recipient)}
            >
              <Dots>{shortenAddress(getDisplayAddress(recipient))}</Dots>
            </a>
          </Button>
        ) : (
          'recipient'
        )}
      </>
    )
  }

  if (dialogState.dest === StepState.Success) {
    if (swapOnDest) {
      return (
        <>
          You sold{' '}
          <Button asChild size="sm" variant="link">
            <a
              target="_blank"
              rel="noreferrer noopener noreferer"
              href={txHash ? chain0.getTransactionUrl(txHash) : ''}
            >
              {amountIn} {token0Symbol}
            </a>
          </Button>{' '}
          for{' '}
          <Button asChild size="sm" variant="link">
            <a
              target="_blank"
              rel="noreferrer noopener noreferer"
              href={dstTxHash ? chain1.getTransactionUrl(dstTxHash) : ''}
            >
              {amountOut} {token1Symbol}
            </a>
          </Button>
        </>
      )
    } else {
      return (
        <>
          Sent{' '}
          <Button asChild size="sm" variant="link">
            <a
              target="_blank"
              rel="noreferrer noopener noreferer"
              href={dstTxHash ? chain1.getTransactionUrl(dstTxHash) : ''}
            >
              {amountOut} {token1Symbol}
            </a>
          </Button>{' '}
          to{' '}
          {recipient
            ? shortenAddress(getDisplayAddress(recipient))
            : 'recipient'}
        </>
      )
    }
  }

  return <span />
}

export enum StepState {
  Sign = 0,
  NotStarted = 1,
  Pending = 2,
  PartialSuccess = 3,
  Success = 4,
  Failed = 5,
}

export const initState = (state: {
  source: StepState
  bridge: StepState
  dest: StepState
}) => {
  return (
    state.source === StepState.NotStarted &&
    state.bridge === StepState.NotStarted &&
    state.dest === StepState.NotStarted
  )
}

export const pendingState = (state: {
  source: StepState
  bridge: StepState
  dest: StepState
}) => {
  return !finishedState(state) && !failedState(state) && !initState(state)
}

export const finishedState = (state: {
  source: StepState
  bridge: StepState
  dest: StepState
}) => {
  if (state.source === StepState.Failed) return true
  return [
    StepState.Success,
    StepState.Failed,
    StepState.PartialSuccess,
  ].includes(state.dest)
}

export const failedState = (state: {
  source: StepState
  bridge: StepState
  dest: StepState
}) => {
  return state.source === StepState.Failed
}

const Completed = ({ partial }: { partial: boolean }) => {
  return (
    <div className="flex w-10 h-10 justify-center items-center">
      <CheckMarkIcon
        width={40}
        height={40}
        className={partial ? '!text-yellow' : ''}
      />
    </div>
  )
}

const Failed = () => {
  return (
    <div className="flex w-10 h-10 justify-center items-center">
      <FailedMarkIcon width={40} height={40} />
    </div>
  )
}

const Loading = () => (
  <Loader
    circleClassName="!text-blue/[0.15]"
    className="!text-blue"
    size={40}
  />
)

const Pending: FC<{ children: ReactNode }> = ({ children }) => {
  return (
    <div className="text-lg w-10 h-10 rounded-full flex justify-center items-center bg-gray-300 text-gray-500 dark:bg-slate-800 dark:text-slate-400 font-semibold">
      {children}
    </div>
  )
}

export const Divider = () => {
  return (
    <div className="h-10 flex justify-center items-center">
      <div className="h-0.5 w-10 bg-gray-200 dark:bg-slate-800 rounded-full" />
    </div>
  )
}

export const GetStateComponent = ({
  state,
  index,
}: {
  state: StepState
  index: number
}) => {
  if (state === StepState.NotStarted) return <Pending>{index}</Pending>
  if (state === StepState.Sign) return <Loading />
  if (state === StepState.Pending) return <Loading />
  if (state === StepState.Success) return <Completed partial={false} />
  if (state === StepState.Failed) return <Failed />
  return <Completed partial={true} />
}
