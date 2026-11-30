import type { IconComponent } from '../../../types'
import { HyperEVMNaked } from '../naked/hyper-evm-naked'

export const HyperEVMCircle: IconComponent = (props) => (
  <HyperEVMNaked
    {...props}
    circle={<circle cx="72" cy="72" r="72" fill="#102623" />}
  />
)
