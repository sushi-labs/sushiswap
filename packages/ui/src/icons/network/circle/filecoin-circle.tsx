import type { IconComponent } from '../../../types'
import { FilecoinNaked } from '../naked/filecoin-naked'

export const FilecoinCircle: IconComponent = (props) => (
  <FilecoinNaked
    {...props}
    circle={<rect width={128} height={128} rx={64} fill="#0090FF" />}
  />
)
