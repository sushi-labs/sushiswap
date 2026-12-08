'use client'
import { createContext, type FC, useContext, useMemo, useState } from 'react'

interface State {
  state: {
    poolCount: number | undefined
    tokenCount: number | undefined
  }
  mutate: {
    setPoolCount: (count: number | undefined) => void
    setTokenCount: (count: number | undefined) => void
  }
}

const CountContext = createContext<State>({} as State)

interface CountProviderProps {
  children: React.ReactNode
}

const CountProvider: FC<CountProviderProps> = ({ children }) => {
  const [poolCount, setPoolCount] = useState<number | undefined>(undefined)
  const [tokenCount, setTokenCount] = useState<number | undefined>(undefined)

  return (
    <CountContext.Provider
      value={useMemo(() => {
        return {
          state: {
            poolCount,
            tokenCount,
          },
          mutate: {
            setPoolCount,
            setTokenCount,
          },
        }
      }, [poolCount, tokenCount])}
    >
      {children}
    </CountContext.Provider>
  )
}

const useCountState = () => {
  const context = useContext(CountContext)
  if (!context) {
    throw new Error('Hook can only be used inside Count Context')
  }

  return context
}

export { CountProvider, useCountState }
