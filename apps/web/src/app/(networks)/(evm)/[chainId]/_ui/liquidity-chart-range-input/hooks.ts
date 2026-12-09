import { useMemo } from 'react'
import { getDensityChartData } from 'src/lib/pool/cl/active-liquidity'
import { useConcentratedActiveLiquidity } from 'src/lib/pool/v3'
import type {
  EvmCurrency,
  SushiSwapV3ChainId,
  SushiSwapV3FeeAmount,
} from 'sushi/evm'

export { getDensityChartData } from 'src/lib/pool/cl/active-liquidity'

interface UseDensityChartData {
  chainId: SushiSwapV3ChainId
  token0: EvmCurrency | undefined
  token1: EvmCurrency | undefined
  feeAmount: SushiSwapV3FeeAmount | undefined
  enabled?: boolean
}

export function useDensityChartData({
  chainId,
  token0,
  token1,
  feeAmount,
  enabled = true,
}: UseDensityChartData) {
  const activeLiquidity = useConcentratedActiveLiquidity({
    chainId,
    token0,
    token1,
    feeAmount,
    enabled,
  })

  return useMemo(() => {
    const data = activeLiquidity.data
    if (!data) return { ...activeLiquidity, data: undefined }

    const inverted = Boolean(
      token0 && token1?.wrap().sortsBefore(token0.wrap()),
    )
    return {
      ...activeLiquidity,
      data: data ? getDensityChartData(data, inverted) : undefined,
    }
  }, [activeLiquidity, token0, token1])
}
