import type React from 'react'
import { CountProvider } from './count-provider'

export default async function Layout(props: {
  children: React.ReactNode
  params: Promise<{ chainId: string }>
}) {
  const { children } = props
  return <CountProvider>{children}</CountProvider>
}
