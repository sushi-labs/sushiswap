import { getAcademyArticles } from '@sushiswap/graph-client/strapi'
import { cacheLife } from 'next/cache'
import { connection } from 'next/server'
import { Suspense } from 'react'

// For Mava's scraper
async function ArticleListPage() {
  'use cache'
  cacheLife({ revalidate: 3600 })

  const { articles } = await getAcademyArticles({
    pagination: {
      limit: 10_000,
    },
  })

  return (
    <div className="flex flex-col">
      {articles.map((article) => (
        <a key={article.id} href={`/academy/${article.slug}`}>
          {article.title}
        </a>
      ))}
    </div>
  )
}

async function ArticleListPageContent() {
  await connection()

  return <ArticleListPage />
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ArticleListPageContent />
    </Suspense>
  )
}
