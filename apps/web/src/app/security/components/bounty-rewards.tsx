import type { ReactElement } from 'react'

const rewards = [
  { severity: 'Critical', reward: 'Up to $200,000' },
  { severity: 'High', reward: 'Up to $20,000' },
  { severity: 'Medium', reward: 'Up to $5,000' },
  { severity: 'Low', reward: '$1,000' },
]

export function BountyRewards(): ReactElement {
  return (
    <dl className="divide-y divide-accent border-y border-accent">
      {rewards.map(({ severity, reward }) => (
        <div
          key={severity}
          className="flex items-center justify-between gap-3 py-[22px]"
        >
          <dt className="text-[17px] font-medium leading-tight">{severity}</dt>
          <dd className="text-right text-xl leading-6 lg:text-[22px] lg:leading-[27px]">
            {reward}
          </dd>
        </div>
      ))}
    </dl>
  )
}
