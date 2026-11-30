import { isSushiSwapChainId } from '@sushiswap/graph-client/data-api'
import { type ChainId, getChainById } from 'sushi'

export const getNetworkName = (network: ChainId) => {
  return getChainById(network).name
}

export const getNetworkKey = (network: ChainId) => {
  return typeof network === 'number' ? getChainById(network).key : network
}

export const replaceNetworkSlug = (network: ChainId, pathname: string) => {
  const pathSegments = pathname.split('/')
  const [, currentNetwork, page, section] = pathSegments

  if (pathname === '/launch' || page === 'launchpad') {
    const suffix = ['create', 'portfolio', 'manage'].includes(section)
      ? `/${section}`
      : ''
    return `/${getNetworkKey(network)}/launchpad${suffix}`
  }
  if (pathname.includes('/pool/')) {
    return `/${getNetworkKey(network)}/explore/pools`
  }
  if (pathname.includes('/token/')) {
    if (isSushiSwapChainId(network)) {
      return `/${getNetworkKey(network)}/explore/tokens`
    }
    return `/${getNetworkKey(network)}/explore/pools`
  }
  if (page === 'vaults' && section) {
    const networkKey = getNetworkKey(network)
    if (currentNetwork === networkKey || currentNetwork === String(network)) {
      return pathname
    }
    return `/${networkKey}/vaults`
  }
  pathSegments[1] = getNetworkKey(network)
  return pathSegments.join('/')
}
