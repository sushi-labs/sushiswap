import type { IconComponent } from '../../../types'
import { CoreNaked } from '../naked/core-naked'

export const CoreCircle: IconComponent = (props) => {
  return (
    <CoreNaked
      {...props}
      circle={<rect width={128} height={128} rx={64} fill="#121212" />}
    />
  )
}
