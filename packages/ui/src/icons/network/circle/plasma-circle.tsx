import type { IconComponent } from '../../../types'
import { PlasmaNaked } from '../naked/plasma-naked'

export const PlasmaCircle: IconComponent = (props) => (
  <PlasmaNaked
    {...props}
    circle={<circle cx="64" cy="64" r="64" fill="#162F29" />}
  />
)
