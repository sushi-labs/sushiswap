import type { IconComponent } from '../../../types'
import { KavaNaked } from '../naked/kava-naked'

export const KavaCircle: IconComponent = (props) => (
  <KavaNaked
    {...props}
    fill="white"
    circle={<rect width="128" height="128" rx="64" fill="#FF433E" />}
  />
)
