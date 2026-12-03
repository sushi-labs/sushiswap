import { getFaqAnswerGroup } from '@sushiswap/graph-client/strapi'
import {
  Breadcrumb,
  Container,
  SkeletonText,
  typographyVariants,
} from '@sushiswap/ui'
import { cacheLife } from 'next/cache'
import { notFound } from 'next/navigation'
import { type ReactNode, Suspense } from 'react'
import AnswerLoading from './[answer-slug]/loading'
import { AnswerGroupLayout } from './components/answer-group-layout'

type AnswerGroupParams = Promise<{ 'answer-group-slug': string }>

interface LayoutProps {
  children: ReactNode
  params: AnswerGroupParams
}

async function getCachedFaqAnswerGroup(slug: string) {
  'use cache'
  cacheLife({ revalidate: 900 })

  return getFaqAnswerGroup({ slug })
}

async function resolveAnswerGroup(params: AnswerGroupParams) {
  const { 'answer-group-slug': slug } = await params

  try {
    return await getCachedFaqAnswerGroup(slug)
  } catch {
    return notFound()
  }
}

async function AnswerGroupHeading({ params }: { params: AnswerGroupParams }) {
  const answerGroup = await resolveAnswerGroup(params)

  return (
    <h1 className={typographyVariants({ variant: 'h1' })}>
      {answerGroup.name}
    </h1>
  )
}

async function AnswerGroupContent({ children, params }: LayoutProps) {
  const answerGroup = await resolveAnswerGroup(params)

  return (
    <AnswerGroupLayout answerGroup={answerGroup}>{children}</AnswerGroupLayout>
  )
}

export default function Layout({ children, params }: LayoutProps) {
  return (
    <div className="animate-slide">
      <div className="bg-secondary">
        <Container maxWidth="4xl" className="px-5 md:px-8 pb-14 pt-4 space-y-6">
          <Breadcrumb replace={{ '-': ' ' }} truncate={false} />
          <Suspense
            fallback={
              <SkeletonText aria-hidden fontSize="3xl" className="max-w-64" />
            }
          >
            <AnswerGroupHeading params={params} />
          </Suspense>
        </Container>
      </div>
      <div className="h-[0.5px] bg-accent w-full" />
      <Suspense
        fallback={
          <Container
            aria-hidden
            maxWidth="4xl"
            className="px-5 pt-8 md:px-8 md:pt-24"
          >
            <AnswerLoading />
          </Container>
        }
      >
        <AnswerGroupContent params={params}>{children}</AnswerGroupContent>
      </Suspense>
    </div>
  )
}
