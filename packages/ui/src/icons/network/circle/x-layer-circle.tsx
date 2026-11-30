import type { IconComponent } from '../../../types'
import { XLayerNaked } from '../naked/x-layer-naked'

export const XLayerCircle: IconComponent = (props) => (
  <XLayerNaked {...props} circle={<circle />} />
)
