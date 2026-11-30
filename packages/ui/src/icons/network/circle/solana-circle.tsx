import type { IconComponent } from '../../../types'
import { SolanaNaked } from '../naked/solana-naked'

export const SolanaCircle: IconComponent = (props) => (
  <SolanaNaked
    {...props}
    circle={<circle cx="128" cy="128" r="128" fill="#000" />}
  />
)
