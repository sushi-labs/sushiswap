import type { IconComponent } from '../../../types'
import { ArbitrumNaked } from '../naked/arbitrum-naked'

export const ArbitrumCircle: IconComponent = (props) => (
  <ArbitrumNaked
    {...props}
    circle={<rect width={128} height={128} rx={64} fill="#2D374B" />}
  />
)
