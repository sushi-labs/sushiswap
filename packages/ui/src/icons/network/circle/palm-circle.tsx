import type { IconComponent } from '../../../types'
import { PalmNaked } from '../naked/palm-naked'

export const PalmCircle: IconComponent = (props) => (
  <PalmNaked
    {...props}
    circle={<rect width={128} height={128} rx={64} fill="white" />}
  />
)
