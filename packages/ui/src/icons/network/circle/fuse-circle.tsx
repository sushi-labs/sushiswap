import type { IconComponent } from '../../../types'
import { FuseNaked } from '../naked/fuse-naked'

export const FuseCircle: IconComponent = (props) => (
  <FuseNaked
    {...props}
    circle={<rect fill="#b4f9ba" rx={64} width={128} height={128} />}
  />
)
