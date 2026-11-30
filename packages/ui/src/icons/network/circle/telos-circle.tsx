import classNames from 'classnames'
import type { IconComponent } from '../../../types'
import { TelosNaked } from '../naked/telos-naked'

export const TelosCircle: IconComponent = (props) => (
  <TelosNaked
    {...props}
    className={classNames(props.className, '!text-white')}
    circle={<rect width={128} height={128} rx={64} fill="#5613FF" />}
  />
)
