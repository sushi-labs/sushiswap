import { Suspense } from 'react'
import { InvitePage } from './_ui/invite-page'

interface PerpsInvitePageProps {
  params: Promise<{ code: string }>
}

export default function PerpsInvitePage(
  props: PerpsInvitePageProps,
): React.JSX.Element {
  return (
    <main className="bg-perps-background min-h-[calc(100vh-56px)]">
      <Suspense fallback={null}>
        <PerpsInvitePageContent {...props} />
      </Suspense>
    </main>
  )
}

async function PerpsInvitePageContent({ params }: PerpsInvitePageProps) {
  const { code } = await params
  return <InvitePage code={code} />
}
