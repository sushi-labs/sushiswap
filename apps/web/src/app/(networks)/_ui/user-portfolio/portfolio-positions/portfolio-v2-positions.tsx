import type { PortfolioV2Position } from '@sushiswap/graph-client/data-api'
import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@sushiswap/ui'
import React, { type FC } from 'react'
import { formatUSD } from 'sushi'
import { type EvmChainId, getEvmChainById } from 'sushi/evm'
import { PortfolioInfoRow } from '../portfolio-info-row'
import { PortfolioPositionTokenIcons } from './portfolio-position-token-icons'

interface PortfolioV2PositionssProps {
  positions: PortfolioV2Position[]
  showManageLinks?: boolean
}

export const PortfolioV2Positions: FC<PortfolioV2PositionssProps> = ({
  positions,
  showManageLinks = true,
}) => (
  <AccordionItem value="v2" className="!border-0">
    <AccordionTrigger className="px-7 underline-offset-2">
      {`V2 Positions (${positions.length})`}
    </AccordionTrigger>
    <AccordionContent className="cursor-default">
      {positions.map((position) => (
        <PortfolioInfoRow
          key={`${position.chainId}:${position.id}`}
          chainId={position.chainId as EvmChainId}
          href={
            showManageLinks
              ? `/${getEvmChainById(position.chainId as EvmChainId).key}/pool/v2/${position.address}/add`
              : undefined
          }
          icon={
            <PortfolioPositionTokenIcons
              token0={position.token0}
              token1={position.token1}
            />
          }
          leftContent={
            <React.Fragment>
              <div className="text-base leading-6 font-medium truncate">
                {position.name}
              </div>
              <div className="text-sm leading-5 text-muted-foreground">
                V2-0.30%
              </div>
            </React.Fragment>
          }
          rightContent={
            <span className="text-base leading-6 font-medium">
              {formatUSD(position.amountUSD)}
            </span>
          }
        />
      ))}
    </AccordionContent>
  </AccordionItem>
)
