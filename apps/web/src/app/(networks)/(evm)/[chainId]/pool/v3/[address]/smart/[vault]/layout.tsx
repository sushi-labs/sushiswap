import {
  getVault,
  isSmartPoolChainId,
  type VaultV1,
} from '@sushiswap/graph-client/data-api'
import { Container } from '@sushiswap/ui'
import { unstable_cache } from 'next/cache'
import { notFound } from 'next/navigation'
import { type ReactElement, type ReactNode, Suspense } from 'react'
import { type EvmChainId, isSushiSwapV3ChainId } from 'sushi/evm'
import { isAddress } from 'viem'
import Loading from './loading'

interface LayoutProps {
  children: ReactNode
  params: Promise<{ chainId: string; vault: string; address: string }>
}

export default function Layout(props: LayoutProps): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <LayoutContent {...props} />
    </Suspense>
  )
}

async function LayoutContent(props: LayoutProps): Promise<ReactElement> {
  const params = await props.params

  const { children } = props

  const chainId = Number(params.chainId) as EvmChainId
  const vaultAddress = params.vault

  if (
    !isSushiSwapV3ChainId(chainId) ||
    !isSmartPoolChainId(chainId) ||
    !isAddress(vaultAddress, { strict: false })
  ) {
    return notFound()
  }

  const vault = (await unstable_cache(
    async () =>
      await getVault({
        chainId,
        vaultAddress,
      }),
    ['vault', `${params.chainId}:${params.vault}`],
    { revalidate: 60 * 15 },
  )()) as NonNullable<VaultV1>

  return (
    <Container maxWidth="5xl" className="px-4">
      {vault.isDeprecated && (
        <div className="text-center text-red dark:text-red-600 w-full pb-8">
          <div className=" font-medium">This vault is deprecated.</div>
          <div className="text-sm">
            {"It will not accrue any fees and won't be readjusted."}
          </div>
        </div>
      )}
      {children}
    </Container>
  )
}
