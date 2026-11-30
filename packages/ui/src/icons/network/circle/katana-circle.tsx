import type { IconComponent } from '../../../types'
import { KatanaNaked } from '../naked/katana-naked'

export const KatanaCircle: IconComponent = (props) => (
  <KatanaNaked
    {...props}
    circle={<rect rx={500} width={1000} height={1000} />}
  />
)
