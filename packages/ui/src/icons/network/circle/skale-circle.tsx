import type { IconComponent } from '../../../types'
import { SkaleNaked } from '../naked/skale-naked'

export const SkaleCircle: IconComponent = (props) => (
  <SkaleNaked
    {...props}
    fill="white"
    circle={<circle cx="64" cy="64" r="64" fill="black" />}
  />
)
