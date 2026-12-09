'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'

export function usePoolFormSearchParams(): [
  URLSearchParams,
  (params: URLSearchParams) => void,
] {
  const pathname = usePathname()
  const routeSearchParams = useSearchParams()
  const [searchParams, setSearchParams] =
    useState<URLSearchParams>(routeSearchParams)

  useEffect(() => {
    setSearchParams(routeSearchParams)
  }, [routeSearchParams])

  const updateSearchParams = useCallback(
    (params: URLSearchParams) => {
      const search = params.toString()
      // Preserve Next's history state so editing a pool form stays on the page.
      history.replaceState(
        history.state,
        '',
        `${pathname}${search ? `?${search}` : ''}${window.location.hash}`,
      )
      setSearchParams(params)
    },
    [pathname],
  )

  return [searchParams, updateSearchParams]
}
