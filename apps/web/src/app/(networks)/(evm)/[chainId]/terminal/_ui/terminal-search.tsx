'use client'
import { MagnifyingGlassIcon } from '@heroicons/react/24/solid'
import { useDebounce } from '@sushiswap/hooks'
import { TextField } from '@sushiswap/ui'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'

/** The Discover query lives in the URL so the header search can drive it. */
export const SEARCH_PARAM = 'q'

const fieldProps = {
  type: 'text',
  variant: 'outline',
  size: 'sm',
  icon: MagnifyingGlassIcon,
  iconProps: {
    className:
      'pointer-events-none !left-[10.5px] !size-[16.5px] text-muted-foreground dark:!text-white/80 black:!text-white/80',
  },
  className:
    '!h-[34px] !min-h-[34px] !pl-[33px] text-[13px] !font-normal leading-[19px] tracking-[-0.02em] placeholder:text-muted-foreground dark:placeholder:!text-white/80 black:placeholder:!text-white/80 focus-visible:!border-black/50 dark:focus-visible:!border-white/50 black:focus-visible:!border-white/50',
  'aria-label': 'Search pools',
  placeholder: 'Search by name, ticker or CA',
} as const

function SearchField({
  root,
  className,
}: {
  root: string
  className?: string
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const onDiscover = pathname === root
  const [input, setInput] = useState(
    onDiscover ? (searchParams.get(SEARCH_PARAM) ?? '') : '',
  )
  const search = useDebounce(input.trim(), 300)

  // On Discover, filter as the user types. Native history updates keep
  // useSearchParams in sync without a navigation, which in Next 16 reloads
  // the page when a param is emptied.
  useEffect(() => {
    if (!onDiscover) return
    const url = new URL(window.location.href)
    if (search) url.searchParams.set(SEARCH_PARAM, search)
    else url.searchParams.delete(SEARCH_PARAM)
    if (url.href !== window.location.href)
      window.history.replaceState(null, '', url)
  }, [onDiscover, search])

  return (
    <form
      role="search"
      className={className}
      onSubmit={(event) => {
        event.preventDefault()
        const query = input.trim()
        if (!onDiscover && query)
          router.push(
            `${root}?${new URLSearchParams({ [SEARCH_PARAM]: query })}`,
          )
      }}
    >
      <TextField {...fieldProps} value={input} onValueChange={setInput} />
    </form>
  )
}

/**
 * Pool search; from another terminal page, submitting opens Discover with it.
 * Without a `root` (static loading shells) it renders disabled.
 */
export function TerminalSearch({
  root,
  className,
}: {
  root?: string
  className?: string
}) {
  const placeholder = (
    <div className={className}>
      <TextField {...fieldProps} value="" disabled />
    </div>
  )
  if (!root) return placeholder
  return (
    // Reading the URL suspends during prerender.
    <Suspense fallback={placeholder}>
      <SearchField root={root} className={className} />
    </Suspense>
  )
}
