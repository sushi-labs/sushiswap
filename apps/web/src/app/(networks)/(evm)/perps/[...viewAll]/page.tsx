import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { getViewAllRoute } from './view-all-hrefs'
import { ViewAllPage } from './view-all-page'

interface PerpsViewAllPageProps {
  params: Promise<{ viewAll: string[] }>
}

export default function PerpsViewAllPage(
  props: PerpsViewAllPageProps,
): React.JSX.Element {
  return (
    <Suspense fallback={null}>
      <PerpsViewAllPageContent {...props} />
    </Suspense>
  )
}

async function PerpsViewAllPageContent({ params }: PerpsViewAllPageProps) {
  const route = getViewAllRoute((await params).viewAll)

  if (!route) {
    return notFound()
  }

  return <ViewAllPage address={route.address} href={route.href} />
}
