import type { IconComponent } from '../../../types'
import { AvalancheNaked } from '../naked/avalanche-naked'

export const AvalancheCircle: IconComponent = (props) => (
  <AvalancheNaked
    {...props}
    fill="#FFFFFF"
    circle={<rect width={128} height={128} rx={64} fill="#E84142" />}
  />
)
