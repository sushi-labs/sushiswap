import { getVault, isSmartPoolChainId } from '@sushiswap/graph-client/data-api'
import { Container } from '@sushiswap/ui'
import { notFound } from 'next/navigation'
import type { ReactElement } from 'react'
import { isSushiSwapV3ChainId } from 'sushi/evm'
import { isAddress } from 'viem'
import { getVaultIdentity } from '../_lib/vaults'
import { VaultDetail } from './_ui/vault-detail'
import { VaultOverview } from './_ui/vault-overview'

export default async function VaultPage({
  params,
}: {
  params: Promise<{ chainId: string; address: string }>
}): Promise<ReactElement> {
  const route = await params
  const chainId = Number(route.chainId)
  const address = route.address.toLowerCase()

  if (
    !isSmartPoolChainId(chainId) ||
    !isSushiSwapV3ChainId(chainId) ||
    !isAddress(address)
  ) {
    return notFound()
  }

  const vault = await getVault({ chainId, vaultAddress: address })
  if (
    !vault ||
    vault.chainId !== chainId ||
    vault.address.toLowerCase() !== address
  ) {
    return notFound()
  }

  const { pair } = getVaultIdentity(vault)
  const apr = vault.stakedAndIncentiveApr1d

  return (
    <Container maxWidth="7xl" className="px-4 pb-8 pt-7 md:pt-10">
      <VaultDetail
        vault={vault}
        apr={apr}
        overview={<VaultOverview vault={vault} pair={pair} apr={apr} />}
      />
    </Container>
  )
}
