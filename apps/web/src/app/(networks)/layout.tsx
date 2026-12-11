import { NetworkProviders } from 'src/app/_common/network-providers'

export default function Layout({ children }: { children: React.ReactNode }) {
  return <NetworkProviders>{children}</NetworkProviders>
}
