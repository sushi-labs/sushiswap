import type { IconComponent } from '../../../types'
import { CeloNaked } from '../naked/celo-naked'

export const CeloCircle: IconComponent = (props) => (
  <CeloNaked
    {...props}
    circle={<rect width={128} height={128} rx={64} fill="#2E3338" />}
  />
)
