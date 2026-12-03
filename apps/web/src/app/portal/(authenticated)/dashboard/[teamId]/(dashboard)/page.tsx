import { Suspense } from 'react'
import { TeamApiKeyCard } from './_common/ui/team-api-key-card'
import { TeamMonthlyUsageCard } from './_common/ui/team-monthly-usage-card'

type PageProps = {
  params: Promise<{ teamId: string }>
}

async function DashboardContent({ params }: PageProps) {
  const teamId = (await params).teamId

  return (
    <div className="space-y-6">
      <TeamMonthlyUsageCard teamId={teamId} />
      <TeamApiKeyCard teamId={teamId} />
    </div>
  )
}

export default function Page({ params }: PageProps): React.JSX.Element {
  return (
    <Suspense fallback={null}>
      <DashboardContent params={params} />
    </Suspense>
  )
}
