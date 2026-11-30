import type { IconComponent } from '../../../types'
import { FantomNaked } from '../naked/fantom-naked'

export const FantomCircle: IconComponent = (props) => (
  <FantomNaked
    {...props}
    fill="white"
    circle={<rect width={128} height={128} rx={64} fill="#13B5EC" />}
  />
)
