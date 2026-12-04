import React from 'react'

import type { IconProps } from '../types'

export function SushiWithTextIcon({
  variant = 'default',
  ...props
}: IconProps & { variant?: 'default' | 'perps' }) {
  const id = React.useId()

  if (variant === 'perps') {
    return (
      <PerpsSushiWithTextIcon gradientId={`sushi-with-text-${id}`} {...props} />
    )
  }

  return (
    <svg
      viewBox="0 0 122 35"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        d="M36.2065 22.522L29.0522 32.5066C28.0104 33.9626 25.9788 34.6038 23.3914 34.396C19.7966 34.0839 15.0212 32.1771 10.4544 28.9013C8.96515 27.846 7.55825 26.6794 6.24576 25.4117C3.82582 23.0656 2.04716 20.6248 1.09467 18.4485C0.052895 16.0565 0.0184407 13.9419 1.06022 12.486L8.23151 2.50133C9.27366 1.04537 11.2879 0.404112 13.8927 0.611948C17.4875 0.906691 22.2455 2.83084 26.8294 6.08964C31.3966 9.36583 34.7483 13.2659 36.172 16.5595C36.295 16.842 36.4039 17.1205 36.4988 17.3949C37.2068 19.4418 37.1253 21.238 36.2065 22.522Z"
        fillRule="evenodd"
        clipRule="evenodd"
        fill={`url(#${id}-paint0_linear_494_3883)`}
      />
      <path
        d="M35.0599 17.0455C33.688 13.908 30.4753 10.2158 26.0996 7.09564C21.7409 3.97552 17.2089 2.1209 13.7879 1.84354C11.704 1.6701 10.0543 2.05174 9.2211 3.21296L9.1859 3.28212C8.40457 4.4437 8.57832 6.09049 9.39448 7.96249C10.7663 11.1174 13.9787 14.8092 18.3378 17.9294C22.696 21.0495 27.2284 22.9045 30.649 23.1818C32.6981 23.3375 34.3134 22.9736 35.164 21.8816L35.2162 21.795C36.0498 20.6508 35.8761 18.9523 35.0599 17.0455ZM28.6522 17.115C28.2702 17.652 27.4889 17.8084 26.5338 17.7215C24.8144 17.5828 22.5571 16.6468 20.3691 15.087C18.181 13.5267 16.5661 11.6891 15.8889 10.1118C15.5069 9.22799 15.4028 8.44805 15.7848 7.91034C16.1671 7.373 16.9485 7.21694 17.9206 7.28647C19.6222 7.44253 21.8973 8.36115 24.0679 9.92139C26.2559 11.4813 27.8708 13.3359 28.5481 14.9135C28.9474 15.7974 29.0515 16.5773 28.6522 17.115V17.115Z"
        fillRule="evenodd"
        clipRule="evenodd"
        fill="#EDF0F3"
      />
      <g filter={`url(#${id}-filter0_ddii_494_3883)`}>
        <path
          d="M115.335 10.3874C114.16 10.3874 113.229 9.46779 113.229 8.31823C113.229 7.15334 114.16 6.24902 115.335 6.24902C116.525 6.24902 117.455 7.15334 117.455 8.31823C117.455 9.46779 116.525 10.3874 115.335 10.3874ZM115.335 29.2249C114.175 29.2249 113.443 28.4585 113.443 27.217V14.3573C113.443 13.1311 114.175 12.3494 115.335 12.3494C116.494 12.3494 117.242 13.1311 117.242 14.3726V27.217C117.242 28.4585 116.494 29.2249 115.335 29.2249Z"
          fill="currentColor"
        />
      </g>
      <g filter={`url(#${id}-filter1_ddii_494_3883)`}>
        <path
          d="M97.6071 29.2243C96.4935 29.2243 95.7002 28.5039 95.7002 27.2164V8.45557C95.7002 7.2447 96.4172 6.49365 97.5766 6.49365C98.7513 6.49365 99.453 7.2447 99.453 8.45557V15.4602H99.5293C100.399 13.483 102.184 12.3641 104.64 12.3641C108.21 12.3641 110.3 14.7245 110.3 18.4491V27.2164C110.3 28.5039 109.506 29.2243 108.393 29.2243C107.279 29.2243 106.501 28.5039 106.501 27.2164V19.2308C106.501 16.9623 105.372 15.5982 103.175 15.5982C100.887 15.5982 99.4988 17.1922 99.4988 19.5833V27.2164C99.4988 28.5039 98.7208 29.2243 97.6071 29.2243Z"
          fill="currentColor"
        />
      </g>
      <g filter={`url(#${id}-filter2_ddii_494_3883)`}>
        <path
          d="M86.3025 29.2409C82.8852 29.2409 80.4901 27.9228 79.7121 25.9762C79.6053 25.7003 79.5596 25.455 79.5596 25.2251C79.5596 24.3055 80.2308 23.723 81.1461 23.723C81.7716 23.723 82.3055 24.0143 82.7937 24.658C83.648 25.8995 84.6244 26.4513 86.4398 26.4513C88.2094 26.4513 89.384 25.7003 89.384 24.4741C89.384 23.4931 88.7738 22.9567 87.111 22.5735L84.4871 21.9757C81.3292 21.2553 79.7731 19.6919 79.7731 17.3315C79.7731 14.312 82.3666 12.3347 86.3635 12.3347C89.4756 12.3347 91.8859 13.8675 92.3894 15.7374C92.4351 15.9367 92.4656 16.1206 92.4656 16.3045C92.4656 17.1016 91.9622 17.6687 91.0011 17.6687C90.4519 17.6687 89.9027 17.4694 89.5519 16.9636C88.8043 15.8447 87.8738 15.1396 86.2719 15.1396C84.6091 15.1396 83.465 15.952 83.465 17.1169C83.465 18.0672 84.1667 18.7109 85.8448 19.0941L88.423 19.6613C91.8402 20.443 93.1979 21.6845 93.1979 24.0909C93.1979 27.2024 90.4214 29.2409 86.3025 29.2409Z"
          fill="currentColor"
        />
      </g>
      <g filter={`url(#${id}-filter3_ddii_494_3883)`}>
        <path
          d="M68.2712 29.2096C64.7624 29.2096 62.5352 26.9258 62.5352 23.1706V14.3573C62.5352 13.0851 63.3132 12.3494 64.4268 12.3494C65.5405 12.3494 66.3337 13.0851 66.3337 14.3726V22.4042C66.3337 24.734 67.4626 25.9908 69.5984 25.9908C71.7952 25.9908 73.1529 24.4274 73.1529 22.067V14.3573C73.1529 13.0851 73.9462 12.3494 75.0598 12.3494C76.1582 12.3494 76.9515 13.0851 76.9515 14.3726V27.2937C76.9515 28.5199 76.2192 29.2249 75.1361 29.2249C74.0377 29.2249 73.2902 28.5199 73.2902 27.2937V26.0981H73.2139C72.3596 28.0754 70.7273 29.2096 68.2712 29.2096Z"
          fill="currentColor"
        />
      </g>
      <g filter={`url(#${id}-filter4_ddii_494_3883)`}>
        <path
          d="M51.4295 29.2866C47.036 29.2866 44.1069 27.4473 43.2526 24.9336C43.1153 24.5658 43.0391 24.1672 43.0391 23.7994C43.0391 22.6958 43.7408 21.9907 44.7782 21.9907C45.6477 21.9907 46.1969 22.3433 46.6241 23.2323C47.3106 25.1482 49.2022 26.0065 51.5516 26.0065C54.206 26.0065 56.0672 24.6884 56.0672 22.8491C56.0672 21.255 54.9688 20.2741 52.1008 19.6763L49.7362 19.1858C45.3274 18.2815 43.2679 16.197 43.2679 12.9629C43.2679 9.06968 46.6698 6.43335 51.4448 6.43335C55.3349 6.43335 58.3555 8.18068 59.2555 11.1082C59.3471 11.3535 59.3928 11.6447 59.3928 12.0126C59.3928 12.9782 58.7064 13.6373 57.6842 13.6373C56.7689 13.6373 56.2045 13.2387 55.7926 12.3804C55.0451 10.5105 53.4738 9.71343 51.4143 9.71343C48.9734 9.71343 47.2343 10.8783 47.2343 12.7329C47.2343 14.235 48.3327 15.2007 51.0787 15.7831L53.4432 16.2736C58.0809 17.2392 60.0336 19.1092 60.0336 22.3893C60.0336 26.6196 56.7232 29.2866 51.4295 29.2866Z"
          fill="currentColor"
        />
      </g>
      <defs>
        <filter
          id={`${id}-filter0_ddii_494_3883`}
          x="109.63"
          y="3.12727"
          width="11.4253"
          height="30.5974"
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy={0.899965} />
          <feGaussianBlur stdDeviation={1.79993} />
          <feComposite in2="hardAlpha" operator="out" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.08 0"
          />
          <feBlend
            mode="plus-darker"
            in2="BackgroundImageFix"
            result="effect1_dropShadow_494_3883"
          />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset />
          <feGaussianBlur stdDeviation={1.56088} />
          <feComposite in2="hardAlpha" operator="out" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.941176 0 0 0 0 0.941176 0 0 0 0 0.941176 0 0 0 0.25 0"
          />
          <feBlend
            mode="normal"
            in2="effect1_dropShadow_494_3883"
            result="effect2_dropShadow_494_3883"
          />
          <feBlend
            mode="normal"
            in="SourceGraphic"
            in2="effect2_dropShadow_494_3883"
            result="shape"
          />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy={0.849744} />
          <feGaussianBlur stdDeviation={0.424872} />
          <feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.07 0"
          />
          <feBlend
            mode="plus-lighter"
            in2="shape"
            result="effect3_innerShadow_494_3883"
          />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy={0.224991} />
          <feGaussianBlur stdDeviation={0.168743} />
          <feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.12 0"
          />
          <feBlend
            mode="plus-lighter"
            in2="effect3_innerShadow_494_3883"
            result="effect4_innerShadow_494_3883"
          />
        </filter>
        <filter
          id={`${id}-filter1_ddii_494_3883`}
          x="92.1003"
          y="3.3719"
          width="21.7993"
          height="30.3523"
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy={0.899965} />
          <feGaussianBlur stdDeviation={1.79993} />
          <feComposite in2="hardAlpha" operator="out" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.08 0"
          />
          <feBlend
            mode="plus-darker"
            in2="BackgroundImageFix"
            result="effect1_dropShadow_494_3883"
          />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset />
          <feGaussianBlur stdDeviation={1.56088} />
          <feComposite in2="hardAlpha" operator="out" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.941176 0 0 0 0 0.941176 0 0 0 0 0.941176 0 0 0 0.25 0"
          />
          <feBlend
            mode="normal"
            in2="effect1_dropShadow_494_3883"
            result="effect2_dropShadow_494_3883"
          />
          <feBlend
            mode="normal"
            in="SourceGraphic"
            in2="effect2_dropShadow_494_3883"
            result="shape"
          />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy={0.849744} />
          <feGaussianBlur stdDeviation={0.424872} />
          <feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.07 0"
          />
          <feBlend
            mode="plus-lighter"
            in2="shape"
            result="effect3_innerShadow_494_3883"
          />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy={0.224991} />
          <feGaussianBlur stdDeviation={0.168743} />
          <feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.12 0"
          />
          <feBlend
            mode="plus-lighter"
            in2="effect3_innerShadow_494_3883"
            result="effect4_innerShadow_494_3883"
          />
        </filter>
        <filter
          id={`${id}-filter2_ddii_494_3883`}
          x="75.9597"
          y="9.21296"
          width="20.8384"
          height="24.5278"
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy={0.899965} />
          <feGaussianBlur stdDeviation={1.79993} />
          <feComposite in2="hardAlpha" operator="out" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.08 0"
          />
          <feBlend
            mode="plus-darker"
            in2="BackgroundImageFix"
            result="effect1_dropShadow_494_3883"
          />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy={0.899965} />
          <feGaussianBlur stdDeviation={1.56088} />
          <feComposite in2="hardAlpha" operator="out" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.941176 0 0 0 0 0.941176 0 0 0 0 0.941176 0 0 0 0.25 0"
          />
          <feBlend
            mode="normal"
            in2="effect1_dropShadow_494_3883"
            result="effect2_dropShadow_494_3883"
          />
          <feBlend
            mode="normal"
            in="SourceGraphic"
            in2="effect2_dropShadow_494_3883"
            result="shape"
          />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy={0.849744} />
          <feGaussianBlur stdDeviation={0.424872} />
          <feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.07 0"
          />
          <feBlend
            mode="plus-lighter"
            in2="shape"
            result="effect3_innerShadow_494_3883"
          />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy={0.224991} />
          <feGaussianBlur stdDeviation={0.168743} />
          <feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.12 0"
          />
          <feBlend
            mode="plus-lighter"
            in2="effect3_innerShadow_494_3883"
            result="effect4_innerShadow_494_3883"
          />
        </filter>
        <filter
          id={`${id}-filter3_ddii_494_3883`}
          x="58.9353"
          y="9.22761"
          width="21.6157"
          height="24.4971"
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy={0.899965} />
          <feGaussianBlur stdDeviation={1.79993} />
          <feComposite in2="hardAlpha" operator="out" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.08 0"
          />
          <feBlend
            mode="plus-darker"
            in2="BackgroundImageFix"
            result="effect1_dropShadow_494_3883"
          />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy={0.899965} />
          <feGaussianBlur stdDeviation={1.56088} />
          <feComposite in2="hardAlpha" operator="out" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.941176 0 0 0 0 0.941176 0 0 0 0 0.941176 0 0 0 0.25 0"
          />
          <feBlend
            mode="normal"
            in2="effect1_dropShadow_494_3883"
            result="effect2_dropShadow_494_3883"
          />
          <feBlend
            mode="normal"
            in="SourceGraphic"
            in2="effect2_dropShadow_494_3883"
            result="shape"
          />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy={0.849744} />
          <feGaussianBlur stdDeviation={0.424872} />
          <feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.07 0"
          />
          <feBlend
            mode="plus-lighter"
            in2="shape"
            result="effect3_innerShadow_494_3883"
          />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy="0.224991" />
          <feGaussianBlur stdDeviation="0.168743" />
          <feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.12 0"
          />
          <feBlend
            mode="plus-lighter"
            in2="effect3_innerShadow_494_3883"
            result="effect4_innerShadow_494_3883"
          />
        </filter>
        <filter
          id={`${id}-filter4_ddii_494_3883`}
          x="39.4392"
          y="3.3116"
          width="24.1939"
          height="30.4749"
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy={0.899965} />
          <feGaussianBlur stdDeviation={1.79993} />
          <feComposite in2="hardAlpha" operator="out" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.08 0"
          />
          <feBlend
            mode="plus-darker"
            in2="BackgroundImageFix"
            result="effect1_dropShadow_494_3883"
          />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy={0.899965} />
          <feGaussianBlur stdDeviation={1.56088} />
          <feComposite in2="hardAlpha" operator="out" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.941176 0 0 0 0 0.941176 0 0 0 0 0.941176 0 0 0 0.25 0"
          />
          <feBlend
            mode="normal"
            in2="effect1_dropShadow_494_3883"
            result="effect2_dropShadow_494_3883"
          />
          <feBlend
            mode="normal"
            in="SourceGraphic"
            in2="effect2_dropShadow_494_3883"
            result="shape"
          />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy={0.849744} />
          <feGaussianBlur stdDeviation={0.424872} />
          <feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.07 0"
          />
          <feBlend
            mode="plus-lighter"
            in2="shape"
            result="effect3_innerShadow_494_3883"
          />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy={0.224991} />
          <feGaussianBlur stdDeviation={0.168743} />
          <feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.12 0"
          />
          <feBlend
            mode="plus-lighter"
            in2="effect3_innerShadow_494_3883"
            result="effect4_innerShadow_494_3883"
          />
        </filter>
        <linearGradient
          id={`${id}-paint0_linear_494_3883`}
          x1="12.7467"
          y1="0.164449"
          x2="24.4834"
          y2="34.8596"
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

function PerpsSushiWithTextIcon({
  gradientId,
  ...props
}: IconProps & { gradientId: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      {...props}
      fill="none"
      viewBox="0 0 116 28"
    >
      <path
        fill={`url(#${gradientId})`}
        fillRule="evenodd"
        d="M29.642 18.15l-5.905 8.256c-.86 1.204-2.537 1.734-4.673 1.562-2.967-.258-6.909-1.834-10.679-4.543a29.824 29.824 0 01-3.474-2.886C2.914 18.6 1.446 16.581.66 14.781c-.86-1.978-.888-3.726-.028-4.93l5.92-8.257C7.41.39 9.072-.14 11.222.032c2.968.243 6.895 1.834 10.679 4.53 3.77 2.708 6.537 5.933 7.712 8.657.101.234.191.464.27.69.584 1.693.517 3.179-.242 4.24z"
        clipRule="evenodd"
      />
      <path
        fill="#fff"
        fillRule="evenodd"
        d="M28.696 13.62c-1.132-2.594-3.784-5.647-7.396-8.228-3.598-2.58-7.339-4.113-10.162-4.343-1.72-.143-3.082.173-3.77 1.133l-.03.057c-.644.96-.5 2.322.173 3.87 1.132 2.61 3.784 5.662 7.382 8.242 3.598 2.58 7.339 4.114 10.162 4.344 1.692.128 3.025-.173 3.727-1.076l.044-.071c.688-.946.544-2.351-.13-3.928zm-5.289.058c-.315.444-.96.573-1.748.501-1.42-.114-3.283-.889-5.09-2.178-1.805-1.29-3.138-2.81-3.697-4.114-.316-.731-.401-1.376-.086-1.82.316-.445.96-.574 1.763-.517 1.404.13 3.282.889 5.074 2.18 1.806 1.289 3.14 2.823 3.698 4.127.33.731.416 1.376.086 1.82z"
        clipRule="evenodd"
      />
      <path
        fill="currentColor"
        d="M43.986 26.696c-1.761 0-3.528-.326-5.3-.977-1.772-.65-3.271-1.51-4.498-2.577l2.881-4.291a12.34 12.34 0 003.314 2.05c1.25.512 2.44.768 3.57.768.94 0 1.73-.171 2.37-.512.651-.342.977-.796.977-1.361 0-.203-.043-.385-.128-.545-.086-.16-.23-.31-.433-.448a4.451 4.451 0 00-.608-.352 5.309 5.309 0 00-.88-.336c-.374-.118-.7-.209-.977-.273a46.676 46.676 0 00-1.169-.304c-5.337-1.302-8.005-3.762-8.005-7.38 0-2.082.817-3.747 2.45-4.996 1.633-1.259 3.789-1.889 6.468-1.889 1.675 0 3.223.256 4.642.769 1.43.512 2.594 1.185 3.49 2.017l-2.593 4.307c-.683-.62-1.532-1.116-2.546-1.49a8.573 8.573 0 00-3.057-.576c-.897 0-1.628.155-2.194.465-.566.31-.848.71-.848 1.2 0 .524.33.956.992 1.297.673.342 1.596.651 2.77.929.395.085.758.176 1.089.272.341.085.81.235 1.409.448.608.203 1.152.427 1.633.673.49.245 1.014.565 1.569.96a6.66 6.66 0 011.377 1.281c.373.46.683 1.014.928 1.665.256.651.384 1.345.384 2.082 0 1.387-.4 2.63-1.2 3.73-.801 1.088-1.89 1.926-3.267 2.513-1.376.587-2.913.88-4.61.88zM68.865 24.759c-1.462 1.291-3.4 1.937-5.811 1.937-2.413 0-4.35-.646-5.812-1.937-1.462-1.302-2.194-3.02-2.194-5.155V9.58h5.316v9.27c0 .811.245 1.462.736 1.953.502.491 1.153.737 1.953.737.801 0 1.447-.246 1.938-.737.501-.49.752-1.142.752-1.953v-9.27h5.316v10.023c0 2.134-.732 3.853-2.194 5.155zM80.264 26.696c-2.679 0-5.102-.833-7.268-2.498l2.353-3.346c1.548 1.164 3.133 1.745 4.755 1.745.705 0 1.27-.096 1.697-.288.427-.203.64-.48.64-.832 0-.363-.224-.64-.672-.833-.437-.192-1.12-.384-2.05-.576-.49-.107-.885-.192-1.184-.256a20.952 20.952 0 01-1.168-.353 8.205 8.205 0 01-1.201-.48c-.3-.17-.64-.395-1.025-.672a3.67 3.67 0 01-.88-.897 5.559 5.559 0 01-.529-1.185 5.047 5.047 0 01-.224-1.537c0-1.195.326-2.214.977-3.058.65-.843 1.505-1.462 2.561-1.857 1.057-.395 2.252-.592 3.586-.592 2.466 0 4.729.72 6.789 2.161l-2.37 3.346c-1.505-.939-2.913-1.408-4.226-1.408-.598 0-1.09.08-1.473.24-.374.16-.56.405-.56.736 0 .352.213.624.64.817.427.181 1.11.368 2.049.56.459.085.849.166 1.169.24.32.075.715.187 1.184.336.47.15.865.31 1.185.48.331.171.678.396 1.04.673.364.267.657.566.881.897.225.33.406.73.545 1.2.15.46.224.966.224 1.521 0 1.804-.7 3.208-2.097 4.211-1.388 1.003-3.17 1.505-5.348 1.505zM100.181 9.181c1.889 0 3.41.571 4.563 1.713 1.163 1.142 1.745 2.658 1.745 4.547v10.855h-5.316v-9.078c0-.875-.25-1.574-.752-2.097-.502-.534-1.169-.8-2.001-.8-.918 0-1.66.271-2.226.816-.555.544-.832 1.26-.832 2.145v9.014h-5.3V2.68h5.3v8.47c1.28-1.314 2.887-1.97 4.819-1.97zM112.364 7.772c-.918 0-1.686-.304-2.305-.912-.619-.62-.929-1.388-.929-2.306 0-.94.31-1.713.929-2.321.619-.62 1.387-.929 2.305-.929.94 0 1.713.31 2.322.929.619.608.928 1.382.928 2.321 0 .918-.309 1.686-.928 2.306-.609.608-1.382.912-2.322.912zm-2.641 18.524V9.58h5.299v16.715h-5.299z"
      />
      <defs>
        <linearGradient
          id={gradientId}
          x1="39.25"
          x2="42.065"
          y1="-0.338"
          y2="31.385"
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
