import {
  type FaqCategory,
  getFaqCategory,
} from '@sushiswap/graph-client/strapi'
import { SkeletonText } from '@sushiswap/ui'
import { cacheLife } from 'next/cache'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'

async function getCachedFaqCategory(slug: string) {
  'use cache'
  cacheLife({ revalidate: 900 })

  return getFaqCategory({ slug })
}

function AnswerGroup({
  category,
  answerGroup,
}: {
  category: FaqCategory
  answerGroup: FaqCategory['answerGroups'][number]
}) {
  return (
    <div>
      <div className="text-xl font-medium border border-accent rounded-t-lg p-6">
        {answerGroup.name}
      </div>
      <div className="border-accent border border-t-0 rounded-b-lg p-6 space-y-3">
        {answerGroup.answers.map((answer) => (
          <div key={answer.slug}>
            <Link
              href={`/faq/${category.slug}/${answerGroup.slug}/${answer.slug}`}
            >
              <div className="hover:text-muted-foreground">{answer.name}</div>
            </Link>
          </div>
        ))}
      </div>
    </div>
  )
}

async function CategoryAnswerGroups({
  params,
}: {
  params: Promise<{ 'category-slug': string }>
}) {
  const { 'category-slug': slug } = await params
  let category

  try {
    category = await getCachedFaqCategory(slug)
  } catch {
    return notFound()
  }

  return (
    <div className="w-full space-y-6">
      <div className="space-y-6">
        {category.answerGroups.map((answerGroup) => (
          <AnswerGroup
            key={answerGroup.slug}
            category={category}
            answerGroup={answerGroup}
          />
        ))}
      </div>
    </div>
  )
}

function CategoryAnswerGroupsFallback() {
  return (
    <div aria-hidden className="w-full rounded-lg border border-accent">
      <div className="border-b border-accent p-6">
        <SkeletonText fontSize="xl" className="max-w-48" />
      </div>
      <div className="space-y-3 p-6">
        <SkeletonText className="max-w-64" />
        <SkeletonText className="max-w-56" />
        <SkeletonText className="max-w-60" />
      </div>
    </div>
  )
}

export default function FaqCategoryPage({
  params,
}: {
  params: Promise<{ 'category-slug': string }>
}) {
  return (
    <Suspense fallback={<CategoryAnswerGroupsFallback />}>
      <CategoryAnswerGroups params={params} />
    </Suspense>
  )
}
