import type { IconComponent } from '../../../types'
import { RootstockNaked } from '../naked/rootstock-naked'

export const RootstockCircle: IconComponent = (props) => (
  <RootstockNaked
    {...props}
    circle={<circle cx="64" cy="64" r="64" fill="#000" />}
  />
)
