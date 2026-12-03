import { getFaqCategory } from '@sushiswap/graph-client/strapi'
import {
  Breadcrumb,
  Container,
  SkeletonText,
  typographyVariants,
} from '@sushiswap/ui'
import { cacheLife } from 'next/cache'
import { notFound } from 'next/navigation'
import { type ReactNode, Suspense } from 'react'
import { CategoryLayout } from './components/category-layout'

async function getCachedFaqCategory(slug: string) {
  'use cache'
  cacheLife({ revalidate: 900 })

  return getFaqCategory({ slug })
}

async function CategoryHeading({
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
    <h1 className={typographyVariants({ variant: 'h1' })}>{category.name}</h1>
  )
}

export default function Layout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ 'category-slug': string }>
}) {
  return (
    <div className="h-full flex flex-col animate-slide">
      <div className="bg-secondary">
        <Container maxWidth="4xl" className="px-5 md:px-8 pb-14 pt-4 space-y-6">
          <Breadcrumb replace={{ '-': ' ' }} truncate={false} />
          <Suspense
            fallback={
              <SkeletonText aria-hidden fontSize="3xl" className="max-w-64" />
            }
          >
            <CategoryHeading params={params} />
          </Suspense>
        </Container>
      </div>
      <div className="h-[0.5px] bg-accent w-full" />
      <CategoryLayout>{children}</CategoryLayout>
    </div>
  )
}
