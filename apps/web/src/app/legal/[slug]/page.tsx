import { Container, Separator } from '@sushiswap/ui'
import { unstable_cache } from 'next/cache'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { getGhostBody } from 'src/app/(cms)/lib/ghost/ghost'
import { legalPages } from '../config'

export async function generateStaticParams() {
  return Object.keys(legalPages).map((slug) => ({ slug: slug }))
}

type Props = {
  params: Promise<{ slug: string }>
}

type LegalPageSlug = keyof typeof legalPages

function isLegalPageSlug(slug: string): slug is LegalPageSlug {
  return Object.hasOwn(legalPages, slug)
}

function getLegalPage(slug: string): (typeof legalPages)[LegalPageSlug] {
  if (!isLegalPageSlug(slug)) {
    notFound()
  }

  return legalPages[slug]
}

export async function generateMetadata(props: Props) {
  const params = await props.params
  const page = getLegalPage(params.slug)

  return {
    title: page.title,
  }
}

async function LegalPageContent(props: Props) {
  const params = await props.params
  const page = getLegalPage(params.slug)

  const {
    title,
    html: body,
    updated_at,
  } = await unstable_cache(
    (slug: string) => getGhostBody(slug),
    [params.slug],
    { revalidate: 86400 },
  )(params.slug)

  if (!title) {
    throw new Error(`${page.title}: title missing`)
  }

  if (!updated_at) {
    throw new Error(`${page.title}: updated_at missing`)
  }

  const lastModified = new Date(updated_at).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  return (
    <Container className="px-6 mt-20 pb-40 space-y-10 animate-slide">
      <div className="flex flex-col gap-3">
        <h1 className="text-4xl font-semibold">{title}</h1>
        <p className="text-sm text-muted-foreground">
          Last modified: {lastModified}
        </p>
      </div>
      <Separator />
      <div
        className="prose dark:prose-invert text-justify"
        dangerouslySetInnerHTML={{
          __html: body,
        }}
      />
    </Container>
  )
}

export default function Page({ params }: Props): React.JSX.Element {
  return (
    <Suspense fallback={null}>
      <LegalPageContent params={params} />
    </Suspense>
  )
}
