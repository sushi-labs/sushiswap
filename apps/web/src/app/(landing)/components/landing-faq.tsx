import { classNames } from '@sushiswap/ui'
import { Minus } from 'lucide-react'
import type { ReactElement } from 'react'
import type { FAQPage, WithContext } from 'schema-dts'

const faqs = [
  {
    question: 'What is Sushi?',
    answer:
      'Sushi is a decentralized exchange and DEX aggregator. Swap and bridge tokens across 30+ chains, trade perps powered by Hyperliquid, and provide liquidity from your own wallet.',
  },
  {
    question: 'Which chains does Sushi support?',
    answer:
      'Sushi supports Ethereum, Arbitrum, Base, Solana, Stellar, and other networks. Available chains vary by product. Open the network selector in Swap to see the available options.',
  },
  {
    question: 'Is Sushi non-custodial?',
    answer:
      'Yes. Sushi connects to your wallet so you can approve transactions yourself. Your wallet provider manages access to your wallet.',
  },
  {
    question: 'How do cross-chain swaps work?',
    answer:
      'Choose the tokens and networks you want to swap between. Sushi quotes a route that can combine swaps and bridging. Review the quote, then confirm in your wallet to receive the output token on the destination chain.',
  },
  {
    question: 'What are the fees?',
    answer:
      'Swap fees depend on the route and network. Cross-chain swaps may also include bridge fees. Review the fee details in your swap quote before confirming. Perps have separate trading fees.',
  },
  {
    question: 'Is Sushi safe?',
    answer:
      'Using Sushi involves smart contract, bridge, and market risks. Verify that you are on the official Sushi site and check token addresses, approvals, and transaction details before signing.',
  },
  {
    question: 'How do perps work on Sushi?',
    answer:
      'Sushi Perps uses Hyperliquid to let you take long or short positions with leverage on perpetual futures. Positions can incur funding payments, and losses can lead to liquidation.',
  },
]

const jsonLd: WithContext<FAQPage> = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map(({ question, answer }) => ({
    '@type': 'Question',
    name: question,
    acceptedAnswer: { '@type': 'Answer', text: answer },
  })),
}

export function LandingFaq(): ReactElement {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <div className="border-t border-accent dark:border-[#2a2a2a]">
        {faqs.map(({ question, answer }, index) => (
          <details
            key={question}
            name="landing-faq"
            open={index === 0}
            className={classNames(
              'group/faq border-b border-inherit pb-3',
              'motion-safe:[&::details-content]:grid motion-safe:[&::details-content]:grid-rows-[0fr] motion-safe:[&::details-content]:opacity-0',
              'motion-safe:open:[&::details-content]:grid-rows-[1fr] motion-safe:open:[&::details-content]:opacity-100',
              'motion-safe:[&::details-content]:[transition:grid-template-rows_250ms_ease-out,opacity_200ms_ease-out,content-visibility_250ms_allow-discrete]',
            )}
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 pb-2.5 pt-[22px] text-[17px] font-medium leading-[21px] [&::-webkit-details-marker]:hidden">
              {question}
              <span
                aria-hidden="true"
                className="relative size-4 shrink-0 text-muted-foreground dark:text-[#8c8c8c]"
              >
                <Minus className="absolute size-4" />
                <Minus className="absolute size-4 rotate-90 group-open/faq:rotate-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out" />
              </span>
            </summary>
            <div className="overflow-hidden">
              <p className="max-w-screen-sm pb-2.5 text-[15px] leading-[1.55] text-muted-foreground dark:text-neutral-400">
                {answer}
              </p>
            </div>
          </details>
        ))}
      </div>
    </>
  )
}
