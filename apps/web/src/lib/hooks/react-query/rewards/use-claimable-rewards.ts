import {
  type QueryClient,
  type UseQueryResult,
  useQuery,
} from '@tanstack/react-query'
import { readContracts } from '@wagmi/core'
import { merklDistributor } from 'src/lib/wagmi/hooks/rewards/abis/merkl-distributor'
import { Amount, maximum } from 'sushi'
import {
  type EvmAddress,
  type EvmCurrency,
  EvmToken,
  MERKL_SUPPORTED_CHAIN_IDS,
  type MerklChainId,
} from 'sushi/evm'
import type { Hex } from 'viem'
import { useConfig } from 'wagmi'
import { merklRewardsValidator } from './validator'

interface UseClaimableRewardsParams {
  chainIds?: MerklChainId[]
  account: EvmAddress | undefined
  enabled?: boolean
}

export type ClaimableRewards = {
  chainId: MerklChainId
  rewardAmounts: Record<string, Amount<EvmCurrency>>
  rewardAmountsUSD: Record<string, number>
  totalRewardsUSD: number
  claimArgs: [EvmAddress[], EvmAddress<'n'>[], bigint[], Hex[][]]
}

type ClaimableRewardsByChain = Partial<Record<MerklChainId, ClaimableRewards>>
type ConfirmedClaims = Record<EvmAddress<'n'>, bigint>

function confirmedClaimsKey(account: EvmAddress, chainId: MerklChainId) {
  return ['confirmedMerklClaims', account.toLowerCase(), chainId] as const
}

export function onMerklRewardsClaimed(
  client: QueryClient,
  { chainId, claimArgs: [users, tokens, amounts] }: ClaimableRewards,
): void {
  const account = users[0]?.toLowerCase()
  if (!account) return

  // A confirmed claim is a lower bound even if the next RPC read lags the receipt.
  const confirmed = client.setQueryData<ConfirmedClaims>(
    confirmedClaimsKey(account, chainId),
    (previous) => {
      const next = { ...previous }
      for (const [i, token] of tokens.entries()) {
        next[token] = maximum(next[token] ?? 0n, amounts[i])
      }
      return next
    },
  )
  const filters = { queryKey: ['claimableMerklRewards', { account }] }
  client.setQueriesData<ClaimableRewardsByChain>(filters, (data) => {
    const { [chainId]: current, ...remaining } = data ?? {}
    if (!current) return
    const [, cachedTokens, cachedAmounts] = current.claimArgs
    // New rewards may have arrived while the claim was confirming.
    if (
      cachedTokens.some(
        (token, i) => cachedAmounts[i] > (confirmed?.[token] ?? 0n),
      )
    ) {
      return
    }
    return remaining
  })
  void client.invalidateQueries(filters)
}

export function useClaimableRewards({
  chainIds = MERKL_SUPPORTED_CHAIN_IDS,
  account,
  enabled = true,
}: UseClaimableRewardsParams): UseQueryResult<ClaimableRewardsByChain> {
  const config = useConfig()

  return useQuery<ClaimableRewardsByChain>({
    queryKey: [
      'claimableMerklRewards',
      { account: account?.toLowerCase(), chainIds },
    ],
    queryFn: async ({ client }) => {
      if (!account)
        throw new Error('Account is required to fetch claimable rewards')
      const url = new URL(`${window.location.origin}/api/merkl/user-rewards`)
      url.searchParams.set('test', `${false}`)
      url.searchParams.set('account', account)

      const res = await Promise.allSettled(
        chainIds.map(async (chainId) => {
          const _url = new URL(url)
          _url.searchParams.set('chainId', `${chainId}`)

          const res = await fetch(_url.toString(), { cache: 'no-store' })
          if (!res.ok) {
            throw new Error(
              `Merkl rewards request for chain ${chainId} failed (HTTP ${res.status})`,
            )
          }
          const [data] = merklRewardsValidator.parse(await res.json())
          if (!data?.rewards.length) return []

          const confirmed = client.getQueryData<ConfirmedClaims>(
            confirmedClaimsKey(account, chainId),
          )
          return data.rewards.map((reward) => ({
            ...reward,
            claimed: maximum(
              reward.claimed,
              confirmed?.[reward.token.address] ?? 0n,
            ),
          }))
        }),
      )

      if (res.length && res.every((result) => result.status === 'rejected')) {
        throw res[0].reason
      }

      const rewards = res
        .flatMap((result) =>
          result.status === 'fulfilled' ? result.value : [],
        )
        .filter((reward) => reward.amount > reward.claimed)
      if (!rewards.length) return {}

      // Merkl's indexed claimed amount can trail a successful claim, even on reload.
      const claimed = await readContracts(config, {
        allowFailure: true,
        contracts: rewards.map(
          ({ token }) =>
            ({
              ...merklDistributor,
              chainId: token.chainId,
              functionName: 'claimed',
              args: [account, token.address],
            }) as const,
        ),
      })
      if (claimed.every((result) => result.status === 'failure')) {
        throw claimed[0].error
      }

      return rewards.reduce<ClaimableRewardsByChain>((accum, reward, i) => {
        const claim = claimed[i]
        if (claim.status === 'failure') return accum

        const unclaimed =
          reward.amount - maximum(reward.claimed, claim.result[0])
        if (unclaimed <= 0n) return accum

        const chainId = reward.token.chainId
        const tokenAddress = reward.token.address
        const token = new EvmToken({ ...reward.token, name: '' })
        const unclaimedAmount = new Amount(token, unclaimed)

        if (!accum[chainId]) {
          accum[chainId] = {
            chainId,
            rewardAmounts: {},
            rewardAmountsUSD: {},
            totalRewardsUSD: 0,
            claimArgs: [[], [], [], []],
          }
        }

        accum[chainId].claimArgs[0].push(account)
        accum[chainId].claimArgs[1].push(tokenAddress)
        accum[chainId].claimArgs[2].push(reward.amount)
        accum[chainId].claimArgs[3].push(reward.proofs)

        const existingRewardAmount = accum[chainId].rewardAmounts[tokenAddress]

        if (existingRewardAmount) {
          const combinedAmount = existingRewardAmount.add(unclaimedAmount)
          accum[chainId].rewardAmounts[tokenAddress] = combinedAmount
        } else {
          accum[chainId].rewardAmounts[tokenAddress] = unclaimedAmount
        }

        const unclaimedAmountUSD =
          Number(unclaimedAmount.toString()) * (reward.token.price ?? 0)

        accum[chainId].rewardAmountsUSD[tokenAddress] =
          (accum[chainId].rewardAmountsUSD[tokenAddress] ?? 0) +
          unclaimedAmountUSD
        accum[chainId].totalRewardsUSD += unclaimedAmountUSD

        return accum
      }, {})
    },
    staleTime: 15000, // 15 seconds
    gcTime: 60000, // 1min
    enabled: Boolean(enabled && account),
  })
}
