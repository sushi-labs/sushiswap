import type { IconComponent } from '../../../types'
import { OkexNaked } from '../naked/okex-naked'

export const OkexCircle: IconComponent = (props) => (
  <OkexNaked
    {...props}
    circle={<rect width={128} height={128} rx={64} fill="black" />}
  />
)
