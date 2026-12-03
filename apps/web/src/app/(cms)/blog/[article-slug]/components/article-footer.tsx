import type { BlogArticle } from '@sushiswap/graph-client/strapi'
import { Button, LinkInternal } from '@sushiswap/ui'
import format from 'date-fns/format'
import type { FC } from 'react'

interface ArticleFooter {
  articles: BlogArticle[]
}

export const ArticleFooter: FC<ArticleFooter> = ({ articles }) => {
  return (
    <section className="relative pt-16">
      <h2 className="mb-6 text-base font-semibold text-primary">
        Latest articles
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-10">
        {articles?.map((article) => (
          <article className="flex flex-col items-start" key={article.id}>
            <h3 className="order-1 text-lg font-semibold text-primary">
              {article.title}
            </h3>
            {article.publishedAt ? (
              <time
                className="text-sm leading-7 text-muted-foreground"
                dateTime={article.publishedAt}
              >
                {format(new Date(article.publishedAt), 'dd MMM yyyy')}
              </time>
            ) : null}
            <Button
              asChild
              className="order-1 mt-6"
              size="sm"
              variant="secondary"
            >
              <LinkInternal href={`/${article.slug}`}>Read more</LinkInternal>
            </Button>
          </article>
        ))}
      </div>
    </section>
  )
}
