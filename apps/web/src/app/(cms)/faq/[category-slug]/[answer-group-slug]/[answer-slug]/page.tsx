import { getFaqAnswer } from '@sushiswap/graph-client/strapi'
import { cacheLife } from 'next/cache'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { getGhostBody } from 'src/app/(cms)/lib/ghost/ghost'
import AnswerLoading from './loading'

async function getCachedAnswer(slug: string) {
  'use cache'
  cacheLife({ revalidate: 3600 })

  const answer = await getFaqAnswer({ slug })
  const { html } = await getGhostBody(answer.ghostSlug)

  return html
}

type AnswerPageProps = {
  params: Promise<{ 'answer-slug': string }>
}

async function AnswerContent({ params }: AnswerPageProps) {
  const { 'answer-slug': slug } = await params
  let body

  try {
    body = await getCachedAnswer(slug)
  } catch {
    return notFound()
  }

  return (
    <div
      className="prose dark:!prose-invert"
      dangerouslySetInnerHTML={{
        __html: body || '',
      }}
    />
  )
}

export default function AnswerPage({
  params,
}: AnswerPageProps): React.JSX.Element {
  return (
    <Suspense fallback={<AnswerLoading />}>
      <AnswerContent params={params} />
    </Suspense>
  )
}
