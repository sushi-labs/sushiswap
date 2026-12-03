import { Suspense } from 'react'
import { getSessionData } from '../../_common/lib/client-config'

type LayoutProps = {
  login: React.ReactNode
  user: React.ReactNode
}

async function SessionContent({ login, user }: LayoutProps) {
  const session = await getSessionData()

  if (session.isLoggedIn) {
    return user
  }

  return login
}

export default function Layout({
  login,
  user,
}: LayoutProps): React.JSX.Element {
  return (
    <Suspense fallback={null}>
      <SessionContent login={login} user={user} />
    </Suspense>
  )
}
