import type { GetPortfolioWallet } from '@sushiswap/graph-client/data-api'
import { SushiIcon } from '@sushiswap/ui/icons/sushi-icon'
import type { ReactElement } from 'react'
import { encode } from 'uqr'

type WalletAddress = NonNullable<GetPortfolioWallet[keyof GetPortfolioWallet]>

export function WalletAddressQrCode({
  address,
  label,
}: {
  address: WalletAddress
  label: string
}): ReactElement {
  // Leave a four-module quiet zone and use high error correction for the logo.
  const { data, size } = encode(address, { border: 4, ecc: 'H', minVersion: 4 })
  const path = data
    .map((row, y) =>
      row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : '')).join(''),
    )
    .join('')
  const logoSize = 5
  const logoStart = (size - logoSize) / 2

  return (
    <svg
      role="img"
      aria-label={`${label} wallet address QR code`}
      viewBox={`0 0 ${size} ${size}`}
      width={224}
      height={224}
      className="mx-auto block h-auto w-full max-w-56 rounded-xl"
    >
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#000" shapeRendering="crispEdges" />
      <rect
        x={logoStart - 1}
        y={logoStart - 1}
        width={logoSize + 2}
        height={logoSize + 2}
        fill="#fff"
      />
      <SushiIcon
        aria-hidden="true"
        x={logoStart}
        y={logoStart}
        width={logoSize}
        height={logoSize}
      />
    </svg>
  )
}
