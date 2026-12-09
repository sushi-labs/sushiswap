'use client'

import { ChevronDownIcon } from '@heroicons/react/20/solid'
import { InformationCircleIcon } from '@heroicons/react/24/solid'
import {
  Button,
  type ButtonProps,
  CardDescription,
  CardHeader,
  CardTitle,
  classNames,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  LinkExternal,
  Select,
  SelectContent,
  SelectItem,
  SelectPrimitive,
} from '@sushiswap/ui'
import { useState } from 'react'
import type { Amount } from 'sushi'
import type { EvmChainId, EvmCurrency } from 'sushi/evm'
import { isSvmChainId, type SvmChainId } from 'sushi/svm'

import {
  ApprovalState,
  useTokenApproval,
} from '../../hooks/approvals/hooks/use-token-approval'
import { RevokeApproveERC20 } from './revoke-approve-erc20'

interface ApproveERC20Props<TChainId extends EvmChainId | SvmChainId>
  extends ButtonProps {
  id: string
  amount: Amount<CurrencyFor<TChainId>> | undefined
  contract: AddressFor<TChainId> | undefined
  enabled?: boolean
  defaultApproveMax?: boolean
}

function ApproveERC20<TChainId extends EvmChainId | SvmChainId>({
  defaultApproveMax,
  ...props
}: ApproveERC20Props<TChainId>) {
  if (props.amount && isSvmChainId(props.amount.currency.chainId)) {
    return <>{props.children}</>
  }

  const _props = props as ApproveERC20Props<EvmChainId>

  return (
    <RevokeApproveERC20 {..._props} id={`revoke-${_props.id}`}>
      <_ApproveERC20 {..._props} defaultApproveMax={defaultApproveMax} />
    </RevokeApproveERC20>
  )
}

function _ApproveERC20({
  id,
  amount,
  contract,
  children,
  className,
  fullWidth = true,
  size = 'xl',
  enabled = true,
  defaultApproveMax = true,
  appearance,
  ...props
}: ApproveERC20Props<EvmChainId>) {
  const isPerps = appearance === 'perps'
  const [max, setMax] = useState(defaultApproveMax)
  const [state, { write }] = useTokenApproval({
    amount,
    spender: contract,
    enabled,
    approveMax: max,
    variant: props?.variant?.includes('perps') ? 'perps' : undefined,
  })

  if (state === ApprovalState.APPROVED || !enabled) {
    return <>{children}</>
  }

  const loading = [
    ApprovalState.UNKNOWN,
    ApprovalState.LOADING,
    ApprovalState.PENDING,
  ].includes(state)
  const optionTitleClassName = isPerps
    ? 'font-semibold'
    : 'font-semibold text-primary'

  return (
    <Select value={`${max}`} onValueChange={(val) => setMax(val === 'true')}>
      <HoverCard openDelay={0} closeDelay={0}>
        <Button
          appearance={appearance}
          disabled={state !== ApprovalState.NOT_APPROVED || !write}
          className={classNames(className, 'group relative')}
          loading={loading}
          onClick={() => write?.()}
          fullWidth={fullWidth}
          size={size}
          testId={id}
          {...props}
        >
          Approve {amount?.currency.symbol} {max ? 'Permanently' : ''}
          <HoverCardTrigger>
            <InformationCircleIcon width={16} height={16} />
          </HoverCardTrigger>
          <div
            className={classNames(
              fullWidth ? 'absolute' : '',
              'right-1 top-1 bottom-1',
            )}
          >
            <SelectPrimitive.Trigger
              asChild
              className={isPerps ? undefined : 'hover:bg-pink-800'}
            >
              <Button
                appearance={appearance}
                asChild
                size={isPerps ? 'xs' : 'sm'}
                variant="ghost"
                name="Select"
                className="!h-full !w-full"
              >
                <ChevronDownIcon className="h-4 w-4" />
              </Button>
            </SelectPrimitive.Trigger>
          </div>
        </Button>
        <HoverCardContent className="!p-0 max-w-[320px]">
          <CardHeader>
            <CardTitle>Approve ERC20</CardTitle>
            <CardDescription>
              We need your approval to execute this transaction on your behalf.{' '}
              <LinkExternal
                target="_blank"
                href="https://www.sushi.com/academy/articles/what-is-token-approval"
                rel="noreferrer"
              >
                Learn more
              </LinkExternal>
            </CardDescription>
          </CardHeader>
        </HoverCardContent>
      </HoverCard>
      <SelectContent className="w-80">
        <SelectItem value="false">
          <div className="flex flex-col">
            <span className={optionTitleClassName}>Approve one-time only</span>
            <span className="text-sm">
              {`You'll give your approval to spend `}
              {amount?.toSignificant(6)} {amount?.currency?.symbol} on your
              behalf
            </span>
          </div>
        </SelectItem>
        <SelectItem value="true">
          <div className="flex flex-col">
            <span className={optionTitleClassName}>
              Approve unlimited amount
            </span>
            <span className="text-sm">
              {`You won't need to approve again next time you want to spend`}{' '}
              {amount?.currency?.symbol}.
            </span>
          </div>
        </SelectItem>
      </SelectContent>
    </Select>
  )
}

export { ApproveERC20, type ApproveERC20Props }
