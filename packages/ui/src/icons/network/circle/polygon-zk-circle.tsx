import type { IconComponent } from '../../../types'
import { PolygonZKNaked } from '../naked/polygon-zk-naked'

export const PolygonZKCircle: IconComponent = (props) => (
  <PolygonZKNaked
    {...props}
    fill="white"
    circle={<rect width="128" height="128" fill="#8247E5" rx={64} />}
  />
)
