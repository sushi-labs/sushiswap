import classNames from 'classnames'
import type { IconComponent } from '../../../types'
import { GnosisNaked } from '../naked/gnosis-naked'

export const GnosisCircle: IconComponent = (props) => (
  <GnosisNaked
    {...props}
    className={classNames(props.className, 'text-gray-700')}
    circle={<rect width="128" height="128" fill="#d0e2ef" rx="64" />}
  />
)
