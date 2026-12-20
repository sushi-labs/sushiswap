import { PaperAirplaneIcon } from '@heroicons/react/24/outline'
import type { PortfolioWalletToken } from '@sushiswap/graph-client/data-api'
import {
  Badge,
  Button,
  Currency,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@sushiswap/ui'
import { NetworkIcon } from '@sushiswap/ui/icons/network-icon'
import { type ReactElement, useState } from 'react'
import { useSidebar } from 'src/app/(networks)/_ui/sidebar/sidebar-provider'
import { getPortfolioTokenCurrency } from 'src/app/(networks)/_ui/user-portfolio/portfolio-tokens/get-portfolio-token-currency'
import { useFiatCurrency } from 'src/lib/fiat-currency/fiat-currency-context'
import { Amount } from 'sushi'
import type { PortfolioHoldingCurrency } from '../portfolio-holdings'

export function PortfolioSendAction({
  hasWallet,
  tokens,
  isLoading,
  isError,
  isRestoring,
  onSend,
}: {
  hasWallet: boolean
  tokens: readonly PortfolioWalletToken[]
  isLoading: boolean
  isError: boolean
  isRestoring: boolean
  onSend(currency: PortfolioHoldingCurrency): void
}): ReactElement {
  const [sendOpen, setSendOpen] = useState(false)
  const { formatFiat } = useFiatCurrency()
  const { open } = useSidebar()

  return (
    <Dialog
      open={sendOpen}
      onOpenChange={(bool) => {
        if (!hasWallet) {
          open('connect')
          return
        }
        setSendOpen(bool)
      }}
    >
      <DialogTrigger asChild disabled={isLoading || isError || isRestoring}>
        <Button
          className="flex-1  lg:hover:!bg-muted lg:min-w-28"
          icon={PaperAirplaneIcon}
          iconProps={{ className: 'text-pink' }}
          variant="ghost"
        >
          Send
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Send tokens</DialogTitle>
          <DialogDescription>
            Select a token to send from your wallet.
          </DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <p role="status" className="text-sm text-muted-foreground">
            Loading tokens&hellip;
          </p>
        ) : isError ? (
          <p role="status" className="text-sm text-muted-foreground">
            Couldn&apos;t load tokens to send.
          </p>
        ) : (
          <div className="flex max-h-[50vh] flex-col gap-1 overflow-auto scroll">
            {tokens.map((token) => {
              const currency = getPortfolioTokenCurrency(token)
              if (!currency) return null

              return (
                <Button
                  key={`${token.chainId}:${token.address}`}
                  variant="ghost"
                  className="!justify-start !rounded-lg"
                  onClick={() => {
                    setSendOpen(false)
                    onSend(currency)
                  }}
                >
                  <Badge
                    position="bottom-right"
                    badgeContent={
                      <div className="bg-background rounded-full">
                        <NetworkIcon
                          width={14}
                          height={14}
                          chainId={token.chainId}
                        />
                      </div>
                    }
                  >
                    <Currency.Icon
                      currency={currency}
                      width={28}
                      height={28}
                      disableLink
                    />
                  </Badge>
                  <div className="flex flex-col items-start ml-2">
                    <div className="text-sm truncate">{token.symbol}</div>
                    <div className="text-muted-foreground text-xs">
                      {token.name}
                    </div>
                  </div>
                  <div className="ml-auto flex flex-col items-end">
                    <div className="text-sm">
                      {new Amount(currency, token.balance).toSignificant(6)}
                    </div>
                    <div className="text-muted-foreground text-xs">
                      {formatFiat(token.amountUSD)}
                    </div>
                  </div>
                </Button>
              )
            })}
            {tokens.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No tokens available to send.
              </p>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
