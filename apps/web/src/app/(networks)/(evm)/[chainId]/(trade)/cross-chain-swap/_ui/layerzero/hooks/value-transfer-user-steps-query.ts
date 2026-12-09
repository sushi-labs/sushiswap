import { queryOptions } from '@tanstack/react-query'
import { fetchValueTransferUserSteps } from 'src/lib/swap/value-transfer/api'
import type { ValueTransferUserStep } from 'src/lib/swap/value-transfer/schemas'

export function valueTransferUserStepsQueryOptions(
  quoteId: string,
): ReturnType<typeof queryOptions<ValueTransferUserStep[]>> {
  return queryOptions<ValueTransferUserStep[]>({
    queryKey: ['value-transfer-user-steps', quoteId],
    queryFn: ({ signal }) => fetchValueTransferUserSteps({ quoteId, signal }),
    staleTime: 20_000,
    retry: false,
  })
}
