import type { IconComponent } from '../../../types'
import { BlastNaked } from '../naked/blast-naked'

export const BlastCircle: IconComponent = (props) => (
  <BlastNaked
    {...props}
    circle={<circle cx="64" cy="64" r="64" fill="black" />}
  />
)
