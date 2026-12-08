export const cookieTypes = [
  'essential',
  'functional',
  'analytical',
  'google',
  'hotjar',
] as const

export type CookieDialogVariant = 'default' | 'networks' | 'perps'

export const cookieDialogButtonVariants = {
  default: 'secondary',
  networks: 'ghost',
  perps: 'perps-secondary',
} as const satisfies Record<CookieDialogVariant, string>

export type CookieType = (typeof cookieTypes)[number]

export const alwaysEnabledCookieTypes = ['essential'] as const

export type ManageAction =
  | {
      type: 'confirm'
    }
  | {
      type: 'set'
      cookieType: CookieType
      enabled: boolean
    }
  | {
      type: 'reject'
    }
