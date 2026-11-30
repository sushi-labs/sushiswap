import type { IconComponent } from '../../../types'
import { HaqqNaked } from '../naked/haqq-naked'

export const HaqqCircle: IconComponent = (props) => {
  return (
    <HaqqNaked
      {...props}
      circle={
        <rect
          width="128"
          height="128"
          x="0.265"
          fill="currentColor"
          className="fill-black dark:fill-white"
          rx="64"
        />
      }
    />
  )
}
