import { Container } from '@sushiswap/ui'
import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from '@tanstack/react-query'
import { Suspense } from 'react'
import { getLoggedInSessionData } from 'src/app/portal/_common/lib/client-config'
import { getUserStyroClient } from 'src/app/portal/_common/lib/styro/styro-client'
import { DashboardSidebar } from './_common/ui/dashboard-sidebar'
import { TeamCookieUpdater } from './_common/ui/team-cookie-updater'

type LayoutProps = {
  children: React.ReactNode
  params: Promise<{ teamId: string }>
}

async function TeamDashboard({ children, params }: LayoutProps) {
  const teamId = (await params).teamId

  const client = await getUserStyroClient()
  const session = await getLoggedInSessionData()

  const [teamResponse, teamMembershipResponse] = await Promise.all([
    client.getTeamsTeamId({
      teamId,
    }),
    client.getTeamsTeamIdMembersUserId({
      teamId,
      userId: session.user.id,
    }),
  ])

  const queryClient = new QueryClient()
  await queryClient.prefetchQuery({
    queryKey: ['portal-getTeamsTeamIdMembersUserId', teamId, session.user.id],
    queryFn: () => {
      return teamMembershipResponse
    },
  })

  return (
    <>
      <TeamCookieUpdater teamId={teamId} />
      <HydrationBoundary state={dehydrate(queryClient)}>
        <div className="inline-flex flex-1 overflow-y-auto flex-col lg:flex-row">
          <DashboardSidebar team={teamResponse.data.team} />
          <div className="overflow-y-auto w-full [scrollbar-gutter:stable]">
            <Container maxWidth="5xl" className="p-4 lg:p-8">
              {children}
            </Container>
          </div>
        </div>
      </HydrationBoundary>
    </>
  )
}

export default function Layout({
  children,
  params,
}: LayoutProps): React.JSX.Element {
  return (
    <Suspense fallback={null}>
      <TeamDashboard params={params}>{children}</TeamDashboard>
    </Suspense>
  )
}
