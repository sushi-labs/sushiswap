import classNames from 'classnames'
import {
  Children,
  type ComponentProps,
  cloneElement,
  type FC,
  isValidElement,
  type ReactNode,
} from 'react'
import type { Icon } from './icon'

export interface IconListProps {
  children: ReactNode
  iconWidth: number
  iconHeight: number
  outline?: 'border' | 'ring'
}

export const IconList: FC<IconListProps> = ({
  children,
  iconWidth,
  iconHeight,
  outline = 'border',
}) => {
  return (
    <div className="flex items-center">
      <div className={classNames('inline-flex')}>
        {Children.map(children, (child, index) => {
          if (isValidElement<ComponentProps<typeof Icon>>(child)) {
            return (
              <div
                className={classNames(
                  'inline-flex rounded-full',
                  outline === 'ring'
                    ? ['ring-2 ring-background', index === 0 && 'z-10']
                    : 'z-10 border-2 ring-gray-50 dark:ring-slate-950',
                )}
                style={{
                  marginLeft:
                    index > 0 ? (outline === 'ring' ? -8 : -iconWidth / 3) : 0,
                }}
              >
                {cloneElement(child, {
                  ...child.props,
                  width: iconWidth || child.props.width,
                  height: iconHeight || child.props.height,
                })}
              </div>
            )
          }
        })}
      </div>
    </div>
  )
}
