import { RadioGroup } from '@headlessui/react'
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  classNames,
  FormSection,
  Toggle,
} from '@sushiswap/ui'
import type { FC } from 'react'

export enum V3PoolType {
  MANUAL = 'manual',
  SMART = 'smart',
}

interface SelectV3PoolTypeWidgetProps {
  poolType: V3PoolType
  setPoolType: (poolType: V3PoolType) => void
  isSmartPoolSupported: boolean
}

export const SelectV3PoolTypeWidget: FC<SelectV3PoolTypeWidgetProps> = ({
  poolType,
  setPoolType,
  isSmartPoolSupported,
}) => {
  return (
    <FormSection
      title="Deposit Option"
      description={
        <>
          Liquidity Vault option lets you choose from a variety of different
          strategies; positions will automatically adhere to the chosen
          strategy, rebalancing when necessary.
          <br />
          <br />
          Manual option lets you customize the price range for the position.
        </>
      }
    >
      <RadioGroup
        value={poolType}
        onChange={setPoolType}
        className="grid grid-cols-2 gap-4"
      >
        <RadioGroup.Option
          value={V3PoolType.SMART}
          disabled={!isSmartPoolSupported}
        >
          {({ checked }) => (
            <Toggle
              variant="ghost"
              pressed={checked}
              asChild
              className={classNames(
                '!h-full !w-full !p-0 !text-left !border-accent !justify-start !rounded-2xl data-[state=on]:!border-pink',
                !isSmartPoolSupported && 'cursor-not-allowed',
              )}
            >
              <Card
                variant="outline"
                className={!isSmartPoolSupported ? 'opacity-40 ' : ''}
              >
                <CardHeader>
                  <CardTitle>Liquidity Vault</CardTitle>
                  <CardDescription>Apply automated strategy</CardDescription>
                </CardHeader>
              </Card>
            </Toggle>
          )}
        </RadioGroup.Option>
        <RadioGroup.Option value={V3PoolType.MANUAL}>
          {({ checked }) => (
            <Toggle
              variant="ghost"
              pressed={checked}
              asChild
              className="!h-full !w-full !p-0 !text-left !border-accent !justify-start !rounded-2xl data-[state=on]:!border-pink"
            >
              <Card variant="outline">
                <CardHeader>
                  <CardTitle>Manual</CardTitle>
                  <CardDescription>Customize price range</CardDescription>
                </CardHeader>
              </Card>
            </Toggle>
          )}
        </RadioGroup.Option>
      </RadioGroup>
    </FormSection>
  )
}
