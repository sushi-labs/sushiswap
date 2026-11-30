import type { IconComponent } from '../../../types'
import { OptimismNaked } from '../naked/optimism-naked'

export const OptimismCircle: IconComponent = (props) => (
  <OptimismNaked
    {...props}
    fill="white"
    circle={<rect width={128} height={128} rx={64} fill="#FF0420" />}
  />
)
