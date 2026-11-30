import type { IconComponent } from '../../../types'
import { RobinhoodNaked } from '../naked/robinhood-naked'

export const RobinhoodCircle: IconComponent = (props) => (
  <RobinhoodNaked {...props} circle />
)
