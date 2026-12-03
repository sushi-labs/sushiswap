import { Container } from '@sushiswap/ui'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { getSession } from 'src/app/portal/_common/lib/client-config'
import { getUserServiceClient } from '../../../_common/lib/zitadel-client'

type LayoutProps = {
  children: React.ReactNode
}

async function EmailVerificationContent({ children }: LayoutProps) {
  const authSession = await getSession()

  if (!authSession.isLoggedIn || authSession.user.email.isVerified) {
    redirect('/portal')
  }

  // Check if the user verified their email in the meantime
  const userServiceClient = getUserServiceClient()
  const result = await userServiceClient.getUserByID({
    $typeName: 'zitadel.user.v2.GetUserByIDRequest',
    userId: authSession.user.id,
  })
  if (
    !result.user ||
    result.user.type.case !== 'human' ||
    !result.user.type.value.email
  ) {
    // Should only happen if the server is down
    throw new Error('Something went wrong')
  }
  if (result.user.type.value.email.isVerified) {
    redirect('/portal/verify/api/set-email-verified')
  }

  return <Container maxWidth="md">{children}</Container>
}

export default function Layout({ children }: LayoutProps): React.JSX.Element {
  return (
    <Suspense fallback={null}>
      <EmailVerificationContent>{children}</EmailVerificationContent>
    </Suspense>
  )
}
