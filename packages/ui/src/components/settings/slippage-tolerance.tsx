import { RadioGroup } from '@headlessui/react'
import { InformationCircleIcon } from '@heroicons/react/20/solid'
import {
  normalizeSlippageTolerance,
  type SlippageToleranceStorageKey,
  useSlippageTolerance,
} from '@sushiswap/hooks'
import classNames from 'classnames'
import { type FC, useState } from 'react'

import { DEFAULT_SLIPPAGE } from 'sushi/evm'
import { Collapsible } from '../animation'
import { CardDescription, CardHeader, CardTitle } from '../card'
import {
  HoverCard,
  HoverCardContent,
  HoverCardPrimitive,
  HoverCardTrigger,
} from '../hover-card'
import { Label } from '../label'
import { Separator } from '../separator'
import { Switch } from '../switch'
import { TextField } from '../text-field'
import { Toggle } from '../toggle'
import { typographyVariants } from '../typography'

const TABS = ['0.1', '0.5', '1.0']

export const SlippageTolerance: FC<{
  options?: {
    storageKey?: SlippageToleranceStorageKey
    defaultValue?: string
    title?: string
  }
  className?: string
  theme?: 'default' | 'perps'
}> = ({ options, className, theme = 'default' }) => {
  const isPerps = theme === 'perps'
  const { defaultValue = DEFAULT_SLIPPAGE, storageKey } = options ?? {}
  const manualFallback =
    defaultValue === 'AUTO' ? DEFAULT_SLIPPAGE : defaultValue
  const [slippageTolerance, setSlippageTolerance] = useSlippageTolerance(
    storageKey,
    defaultValue,
  )
  const isAuto = slippageTolerance === 'AUTO'
  const [draft, setDraft] = useState<string>()

  function onChange(value: string) {
    const validValue = normalizeSlippageTolerance(value)
    setDraft(validValue === undefined ? value : undefined)
    if (validValue !== undefined) {
      setSlippageTolerance(validValue)
    }
  }

  const manualPercent = isAuto ? undefined : Number(slippageTolerance)
  const warning =
    manualPercent === undefined
      ? undefined
      : manualPercent <= 0.05
        ? 'Your transaction may be reverted due to low slippage tolerance'
        : manualPercent >= 5
          ? 'Your transaction may be frontrun due to high slippage tolerance'
          : undefined

  return (
    <HoverCard openDelay={0} closeDelay={0}>
      <div className={classNames(className, 'p-4 rounded-lg')}>
        <div className="flex justify-between items-center gap-4">
          <div className="flex flex-col gap-2">
            <Label className={classNames(isPerps && 'text-perps-muted')}>
              Automatic Slippage Tolerance
            </Label>
            <span
              className={typographyVariants({
                variant: 'muted',
                className: classNames(
                  'text-sm',
                  isPerps && '!text-perps-muted-50',
                ),
              })}
            >
              Turn off automatic slippage tolerance <br /> to adjust the value.
            </span>
          </div>
          <Switch
            checked={isAuto}
            onCheckedChange={(checked) => {
              setDraft(undefined)
              setSlippageTolerance(checked ? 'AUTO' : manualFallback)
            }}
            className={classNames(
              isPerps &&
                'data-[state=checked]:!bg-perps-blue data-[state=unchecked]:!bg-white/[0.08] focus-visible:!ring-perps-blue',
            )}
            thumbClassName={classNames(
              isPerps && 'data-[state=unchecked]:!bg-perps-muted-50',
            )}
          />
        </div>
        <div
          className={classNames(
            'my-4 h-px w-full dark:bg-slate-200/5 bg-gray-900/5',
            isPerps && '!bg-white/[0.06]',
          )}
        />
        <div
          className={classNames(
            'flex justify-between gap-[60px]',
            isAuto && 'items-center',
            !isAuto && (warning ? 'mb-2' : 'mb-3'),
          )}
        >
          <div className="flex flex-col gap-2">
            <Label
              className={classNames(
                'flex items-center gap-1',
                isPerps && 'text-perps-muted',
              )}
            >
              {options?.title || 'Slippage'}{' '}
              <HoverCardTrigger>
                <InformationCircleIcon width={16} height={16} />
              </HoverCardTrigger>
              <HoverCardPrimitive.Portal>
                <HoverCardContent
                  className={classNames(
                    '!p-0 max-w-[320px] z-[1080]',
                    isPerps &&
                      '!border-white/[0.07] !bg-perps-background/95 !text-perps-muted backdrop-blur-2xl',
                  )}
                >
                  <CardHeader>
                    <CardTitle>Slippage</CardTitle>
                    <CardDescription
                      className={classNames(
                        'prose',
                        isPerps && '!text-perps-muted-50',
                      )}
                    >
                      <p>
                        Slippage is the difference between the expected value of
                        output from a trade and the actual value due to asset
                        volatility and liquidity depth. If the actual slippage
                        falls outside of the user-designated range, the
                        transaction will revert.
                      </p>
                      <a
                        className="text-blue hover:underline"
                        target="_blank"
                        href="https://www.sushi.com/academy/articles/what-is-slippage-price-impact"
                        rel="noreferrer"
                      >
                        Learn more
                      </a>
                    </CardDescription>
                  </CardHeader>
                </HoverCardContent>
              </HoverCardPrimitive.Portal>
            </Label>
            {warning && <span className="text-sm text-red">{warning}</span>}
          </div>
          <span
            className={classNames(
              warning ? '!text-red' : 'dark:text-slate-400 text-gray-600',
              isPerps && !warning && '!text-perps-muted-50',
              'text-sm font-semibold',
            )}
          >
            {isAuto ? 'Auto' : `${slippageTolerance}%`}
          </span>
        </div>
        <Collapsible open={!isAuto}>
          <div
            className={classNames(
              'flex gap-1 items-center border border-accent rounded-xl bg-secondary p-0.5',
              isPerps && '!border-white/[0.06] !bg-white/[0.04]',
            )}
          >
            <RadioGroup value={slippageTolerance} onChange={onChange}>
              <div className="flex gap-1 items-center">
                {TABS.map((tab, i) => (
                  <RadioGroup.Option
                    className={classNames(
                      'h-[40px]',
                      isPerps &&
                        '!text-perps-muted-50 hover:!bg-white/[0.05] data-[state=on]:!bg-perps-blue/15 data-[state=on]:!text-perps-blue',
                    )}
                    key={i}
                    value={tab}
                    as={Toggle}
                    size="sm"
                    pressed={slippageTolerance === tab}
                  >
                    {tab}%
                  </RadioGroup.Option>
                ))}
              </div>
            </RadioGroup>

            <Separator
              orientation="vertical"
              className={classNames(
                'min-h-[36px]',
                isPerps && '!bg-white/[0.06]',
              )}
            />
            <TextField
              type="number"
              value={draft ?? (isAuto ? '' : slippageTolerance)}
              onValueChange={onChange}
              onBlur={() => setDraft(undefined)}
              isError={Boolean(draft)}
              placeholder="Custom"
              id="slippage-tolerance"
              maxDecimals={2}
              unit="%"
              className={classNames(
                isPerps &&
                  '!bg-transparent !text-perps-muted placeholder:!text-perps-muted-50',
              )}
              wrapperClassName={classNames(
                isPerps &&
                  '[&>div]:!bg-transparent [&>div]:!text-perps-muted-50',
              )}
            />
          </div>
        </Collapsible>
      </div>
    </HoverCard>
  )
}
