import React from 'react'

import type { IconProps } from '../types'

export const SUSHI_ICON_ASPECT_RATIO = 990 / 916

export function SushiIcon({
  variant = 'default',
  ...props
}: IconProps & { variant?: 'default' | 'perps' }) {
  const id = React.useId()
  const Icon = variant === 'perps' ? PerpsSushiIconBase : SushiIconBase

  return <Icon gradientId={`sushi-${id}`} {...props} />
}

export interface SushiIconBaseProps extends React.ComponentProps<'svg'> {
  gradientId: string
}

export function SushiIconBase({ gradientId, ...props }: SushiIconBaseProps) {
  return (
    <svg
      viewBox="0 0 37 34"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        d="M35.9106 21.9483L28.7563 31.9329C27.7146 33.3888 25.6829 34.0301 23.0955 33.8223C19.5007 33.5101 14.7253 31.6034 10.1585 28.3276C8.66926 27.2722 7.26236 26.1057 5.94986 24.838C3.52992 22.4919 1.75127 20.0511 0.798773 17.8747C-0.243003 15.4828 -0.277458 13.3682 0.764319 11.9122L7.93561 1.9276C8.97776 0.471641 10.992 -0.169618 13.5968 0.0382178C17.1916 0.33296 21.9496 2.25711 26.5335 5.51591C31.1007 8.7921 34.4524 12.6922 35.8761 15.9857C35.9991 16.2683 36.108 16.5467 36.2029 16.8211C36.9109 18.8681 36.8294 20.6643 35.9106 21.9483Z"
        fillRule="evenodd"
        clipRule="evenodd"
        fill={`url(#${gradientId})`}
      />
      <path
        d="M34.764 16.4718C33.3921 13.3343 30.1794 9.64204 25.8037 6.52191C21.445 3.40179 16.913 1.54717 13.492 1.26981C11.4081 1.09636 9.7584 1.47801 8.9252 2.63923L8.89 2.70839C8.10867 3.86997 8.28242 5.51676 9.09858 7.38876C10.4704 10.5436 13.6828 14.2355 18.0419 17.3556C22.4001 20.4758 26.9325 22.3307 30.3531 22.6081C32.4022 22.7638 34.0175 22.3999 34.8681 21.3078L34.9203 21.2213C35.7539 20.0771 35.5802 18.3785 34.764 16.4718ZM28.3563 16.5413C27.9743 17.0783 27.193 17.2347 26.2379 17.1478C24.5185 17.0091 22.2612 16.0731 20.0732 14.5132C17.8851 12.953 16.2702 11.1154 15.593 9.53812C15.2111 8.65426 15.1069 7.87432 15.4889 7.33661C15.8712 6.79927 16.6526 6.64321 17.6247 6.71274C19.3263 6.8688 21.6014 7.78742 23.772 9.34766C25.96 10.9075 27.5749 12.7622 28.2522 14.3398C28.6515 15.2236 28.7556 16.0036 28.3563 16.5413V16.5413Z"
        fillRule="evenodd"
        clipRule="evenodd"
        fill="#EDF0F3"
      />
      <defs>
        <linearGradient
          id={gradientId}
          x1="12.4508"
          y1="-0.409281"
          x2="24.1875"
          y2="34.2859"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#27B0E6" />
          <stop offset="0.044" stopColor="#49A1DB" />
          <stop offset="0.11841" stopColor="#7D8ACA" />
          <stop offset="0.21562" stopColor="#A279BD" />
          <stop offset="0.29605" stopColor="#BA6FB6" />
          <stop offset="0.37529" stopColor="#C26BB3" />
          <stop offset="0.46788" stopColor="#D563AD" />
          <stop offset="0.57967" stopColor="#E65BA7" />
          <stop offset="0.70861" stopColor="#F156A3" />
          <stop offset="0.82293" stopColor="#F853A1" />
          <stop offset="1" stopColor="#FA52A0" />
        </linearGradient>
      </defs>
    </svg>
  )
}

function PerpsSushiIconBase({ gradientId, ...props }: SushiIconBaseProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      {...props}
      fill="none"
      viewBox="0 0 990 916"
    >
      <path
        fill={`url(#${gradientId})`}
        fillRule="evenodd"
        d="M969.311 593.493l-193.11 269.99c-28.12 39.37-82.96 56.71-152.8 51.09-97.03-8.44-225.93-60-349.2-148.58a975.047 975.047 0 01-113.6-94.36c-65.32-63.44-113.33-129.44-139.04-188.29-28.12-64.68-29.05-121.86-.93-161.23L214.2 52.123c28.13-39.37 82.5-56.71 152.81-51.09 97.03 7.97 225.46 60 349.19 148.12 123.28 88.59 213.75 194.05 252.18 283.11 3.32 7.64 6.26 15.17 8.82 22.59 19.11 55.35 16.91 103.92-7.89 138.64z"
        clipRule="evenodd"
      />
      <path
        fill="#fff"
        fillRule="evenodd"
        d="M938.381 445.383c-37.03-84.84-123.75-184.68-241.86-269.05-117.65-84.37-239.98-134.52-332.32-142.02-56.25-4.69-100.78 5.63-123.27 37.03l-.95 1.87c-21.09 31.41-16.4 75.94 5.63 126.56 37.03 85.31 123.74 185.14 241.4 269.51 117.64 84.371 239.98 134.53 332.31 142.03 55.31 4.21 98.91-5.629 121.87-35.159l1.41-2.341c22.5-30.94 17.81-76.87-4.22-128.43zm-172.96 1.88c-10.31 14.52-31.4 18.75-57.18 16.4-46.41-3.75-107.34-29.06-166.4-71.24-59.06-42.19-102.65-91.88-120.93-134.53-10.31-23.9-13.12-44.99-2.81-59.53 10.32-14.53 31.41-18.75 57.65-16.87 45.93 4.22 107.34 29.06 165.93 71.25 59.06 42.18 102.65 92.33 120.93 134.99 10.78 23.9 13.59 44.99 2.81 59.53z"
        clipRule="evenodd"
      />
      <defs>
        <linearGradient
          id={gradientId}
          x1="336.076"
          x2="653.893"
          y1="-11.067"
          y2="926.765"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#27B0E6" />
          <stop offset="0.107" stopColor="#49A1DB" />
          <stop offset="0.288" stopColor="#7D8ACA" />
          <stop offset="0.445" stopColor="#A279BD" />
          <stop offset="0.572" stopColor="#BA6FB6" />
          <stop offset="0.651" stopColor="#C26BB3" />
          <stop offset="0.678" stopColor="#D563AD" />
          <stop offset="0.715" stopColor="#E65BA7" />
          <stop offset="0.76" stopColor="#F156A3" />
          <stop offset="0.824" stopColor="#F853A1" />
          <stop offset="1" stopColor="#FA52A0" />
        </linearGradient>
      </defs>
    </svg>
  )
}
