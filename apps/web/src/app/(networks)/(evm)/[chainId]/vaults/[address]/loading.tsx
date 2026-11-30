import { Container, SkeletonBox } from '@sushiswap/ui'
import type { ReactElement } from 'react'

export default function VaultLoading(): ReactElement {
  return (
    <Container
      maxWidth="7xl"
      className="flex flex-col gap-6 px-4 pb-8 pt-7 md:pt-10"
      role="status"
      aria-busy
    >
      <span className="sr-only">Loading vault details</span>
      <SkeletonBox className="h-5 w-24" />
      <SkeletonBox className="h-14 w-52" />
      <div className="grid gap-4 md:grid-cols-2">
        <SkeletonBox className="h-64 md:h-80" />
        <SkeletonBox className="h-64 md:h-80" />
      </div>
    </Container>
  )
}
