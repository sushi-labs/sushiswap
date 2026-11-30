import type { IconComponent } from '../../../types'
import { ApeNaked } from '../naked/ape-naked'

export const ApeCircle: IconComponent = (props) => (
  <ApeNaked
    {...props}
    circle={<rect width="30" height="30" rx="15" fill="#fff" />}
  />
)
