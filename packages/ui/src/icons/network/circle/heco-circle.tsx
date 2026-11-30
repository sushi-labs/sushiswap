import type { IconComponent } from '../../../types'
import { HecoNaked } from '../naked/heco-naked'

export const HecoCircle: IconComponent = (props) => (
  <HecoNaked
    {...props}
    circle={<rect width={128} height={128} rx={64} fill="white" />}
  />
)
