import type { Metadata } from 'next'
import type React from 'react'
import { SanctionedAddressDialog } from 'src/lib/wagmi/components/sanctioned-address-dialog'
import { Providers } from './providers'

export const metadata: Metadata = {
  title: {
    default: 'Sushi 🍣',
    template: '%s | Sushi 🍣',
  },
}

export default function EvmLayout({ children }: { children: React.ReactNode }) {
  return (
    <Providers>
      <div className="flex flex-col h-full w-full">
        <SanctionedAddressDialog />
        {children}
      </div>
    </Providers>
  )
}
