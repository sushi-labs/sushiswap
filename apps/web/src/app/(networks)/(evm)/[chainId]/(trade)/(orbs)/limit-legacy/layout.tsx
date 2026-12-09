import type { Metadata } from 'next'
import { TwapLayout } from '../_ui/twap-layout'

export const metadata: Metadata = {
  title: 'Limit (Legacy)',
  description: 'View and cancel existing Orbs limit orders.',
}

export default async function LegacyLimitLayout(props: {
  children: React.ReactNode
  params: Promise<{ chainId: string }>
}): Promise<React.JSX.Element> {
  const params = await props.params
  const { children } = props
  const chainId = +params.chainId

  return <TwapLayout chainId={chainId}>{children}</TwapLayout>
}
