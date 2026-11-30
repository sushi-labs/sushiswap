import type { IconComponent } from '../../../types'
import { ZetaChainNaked } from '../naked/zeta-chain-naked'

export const ZetaChainCircle: IconComponent = (props) => (
  <ZetaChainNaked
    {...props}
    circle={<circle cx="64" cy="64" r="64" fill="#005741" />}
  />
)
