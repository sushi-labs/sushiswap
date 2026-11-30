import type { IconComponent } from '../../../types'
import { MantleNaked } from '../naked/mantle-naked'

export const MantleCircle: IconComponent = (props) => (
  <MantleNaked
    {...props}
    circle={<rect width="128" height="128" rx="64" fill="#000" />}
  />
)
