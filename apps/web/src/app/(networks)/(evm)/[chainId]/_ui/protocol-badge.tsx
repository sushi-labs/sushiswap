import { classNames } from '@sushiswap/ui'
import type { ComponentProps, CSSProperties, JSX } from 'react'
import { SushiSwapProtocol } from 'sushi/evm'
import { statsChartColors } from './stats-chart-colors'

const protocols: Record<SushiSwapProtocol, { label: string; color?: string }> =
  {
    [SushiSwapProtocol.SUSHISWAP_V2]: {
      label: 'V2',
      color: statsChartColors.v2,
    },
    [SushiSwapProtocol.SUSHISWAP_V3]: {
      label: 'V3',
      color: statsChartColors.v3,
    },
    [SushiSwapProtocol.SUSHISWAP_V4]: {
      label: 'V4',
      color: statsChartColors.v4,
    },
    [SushiSwapProtocol.BLADE]: {
      label: 'BLADE',
    },
  }

type ProtocolBadgeProps = ComponentProps<'div'> & {
  protocol: SushiSwapProtocol
  size?: 'default' | 'lg'
}

export function ProtocolBadge({
  protocol,
  size = 'default',
  className,
  style,
  ...props
}: ProtocolBadgeProps): JSX.Element | null {
  if (!Object.hasOwn(protocols, protocol)) return null

  const badge = protocols[protocol]
  const badgeStyle:
    | (CSSProperties & { '--protocol-badge-color'?: string })
    | undefined = badge.color
    ? { '--protocol-badge-color': badge.color, ...style }
    : style

  return (
    <div
      {...props}
      style={badgeStyle}
      className={classNames(
        'whitespace-nowrap rounded-full',
        badge.color
          ? 'bg-[color:color-mix(in_srgb,var(--protocol-badge-color)_20%,transparent)] text-[color:var(--protocol-badge-color)]'
          : 'bg-blue/20 text-blue',
        size === 'lg'
          ? 'text-sm px-2 py-1 font-semibold mt-0.5'
          : 'text-[10px] px-2',
        className,
      )}
    >
      {badge.label}
    </div>
  )
}
