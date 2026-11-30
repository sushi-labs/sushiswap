import type { IconComponent } from '../../../types'
import { PolygonNaked } from '../naked/polygon-naked'

export const PolygonCircle: IconComponent = (props) => (
  <PolygonNaked
    {...props}
    fill="white"
    circle={<rect width={128} height={128} rx={64} fill="#8247E5" />}
  />
)
