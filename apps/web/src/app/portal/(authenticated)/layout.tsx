import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { getSessionData } from '../_common/lib/client-config'

type LayoutProps = {
  children: React.ReactNode
}

async function AuthenticatedContent({ children }: LayoutProps) {
  const authSession = await getSessionData()

  if (!authSession.isLoggedIn) {
    redirect('/portal')
  }

  return children
}

export default function Layout({ children }: LayoutProps): React.JSX.Element {
  return (
    <Suspense fallback={null}>
      <AuthenticatedContent>{children}</AuthenticatedContent>
    </Suspense>
  )
}
