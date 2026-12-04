'use client'

import { InterfaceEventName, sendAnalyticsEvent } from '@sushiswap/telemetry'
import classNames from 'classnames'
import Link from 'next/link'
import type { AnchorHTMLAttributes, FC } from 'react'
import { useUIAppearance } from '../ui-appearance'

const LinkInternal = Link
const LinkExternal: FC<AnchorHTMLAttributes<HTMLAnchorElement>> = ({
  target = '_blank',
  rel = 'noopener noreferrer',
  ...props
}) => {
  const appearance = useUIAppearance()

  return (
    <button
      onClick={() =>
        sendAnalyticsEvent(InterfaceEventName.EXTERNAL_LINK_CLICK, {
          label: props.href,
        })
      }
      type="button"
    >
      <a
        {...props}
        target={target}
        rel={rel}
        className={classNames(
          'cursor-pointer hover:underline',
          appearance === 'perps' ? 'text-blue' : 'text-pink',
        )}
      />
    </button>
  )
}

export { LinkExternal, LinkInternal }
