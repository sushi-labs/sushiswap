import { InformationCircleIcon } from '@heroicons/react/24/outline'
import {
  classNames,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  TextField,
} from '@sushiswap/ui'
import { Rocket } from 'lucide-react'
import type { UseFormReturn } from 'react-hook-form'
import type { PreparedLaunchpadLogoFile } from '../../_lib/launchpad-logo'
import {
  SUSHI_V2_FEE_DISPOSITION_DESCRIPTIONS,
  SUSHI_V2_FEE_DISPOSITION_LABELS,
  SUSHI_V2_FEE_DISPOSITION_ORDER,
} from '../../_providers/sushi-v2/contract'
import { LaunchpadCard } from '../../_ui/_common/launchpad-card'
import { LaunchpadLogoInput } from '../../_ui/_common/launchpad-logo-input'
import { CreateLaunchPreview } from './create-launch-preview'
import type { CreateLaunchForm } from './create-launch-types'

export function CreateLaunchDetailsStep({
  methods,
  logo,
  onLogoChange,
  onLogoProcessingChange,
  previewImageUrl,
  values,
  onContinue,
}: {
  methods: UseFormReturn<CreateLaunchForm>
  logo: PreparedLaunchpadLogoFile | null
  onLogoChange: (logo: PreparedLaunchpadLogoFile | null) => void
  onLogoProcessingChange: (isProcessing: boolean) => void
  previewImageUrl?: string
  values: CreateLaunchForm
  onContinue: () => void
}) {
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
      <div className="space-y-3">
        <LaunchpadCard className="p-5 sm:p-7" fullWidth>
          <div>
            <h2 className="text-base font-semibold text-primary">
              Token basics
            </h2>
            <div className="mt-5 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField
                  control={methods.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Token name</FormLabel>
                      <FormControl>
                        <TextField
                          type="text"
                          placeholder="e.g. Nori Club"
                          className="!bg-muted !text-primary"
                          {...field}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={methods.control}
                  name="symbol"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Symbol</FormLabel>
                      <FormControl>
                        <TextField
                          type="text"
                          placeholder="e.g. NORI"
                          className="!bg-muted !text-primary"
                          {...field}
                          onChange={(event) =>
                            field.onChange(event.target.value.toUpperCase())
                          }
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted p-4 shadow-sm">
                <div>
                  <div className="text-xs text-muted-foreground">
                    Total supply
                  </div>
                  <div className="mt-1 font-semibold">1B</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Decimals</div>
                  <div className="mt-1 font-semibold">18</div>
                </div>
              </div>
            </div>
          </div>
        </LaunchpadCard>

        <LaunchpadCard className="p-5 sm:p-7" fullWidth>
          <div>
            <h2 className="text-base font-semibold text-primary">
              Launch configuration
            </h2>
            <div className="mt-5 space-y-5">
              <FormField
                control={methods.control}
                name="feeDisposition"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-1">
                      <span>Creator fee mode</span>
                      <HoverCard openDelay={150} closeDelay={50}>
                        <HoverCardTrigger asChild>
                          <span
                            role="button"
                            tabIndex={0}
                            aria-label="Explain creator fee modes"
                            className="inline-flex text-muted-foreground outline-none transition-colors hover:text-primary focus-visible:text-primary"
                          >
                            <InformationCircleIcon className="h-4 w-4" />
                          </span>
                        </HoverCardTrigger>
                        <HoverCardContent
                          forceMount
                          side="top"
                          className="max-w-[320px] space-y-2 whitespace-normal !bg-background !px-3 !py-2 text-left text-xs"
                        >
                          {SUSHI_V2_FEE_DISPOSITION_ORDER.map((disposition) => (
                            <p key={disposition}>
                              <span className="font-semibold">
                                {SUSHI_V2_FEE_DISPOSITION_LABELS[disposition]}:
                              </span>{' '}
                              {
                                SUSHI_V2_FEE_DISPOSITION_DESCRIPTIONS[
                                  disposition
                                ]
                              }
                            </p>
                          ))}
                        </HoverCardContent>
                      </HoverCard>
                    </FormLabel>
                    <Select
                      name={field.name}
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger
                          ref={field.ref}
                          onBlur={field.onBlur}
                          className="w-full !border !border-accent !bg-muted !text-primary focus:!border-pink"
                        >
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="!bg-background backdrop-blur-2xl">
                        <SelectItem value="DISTRIBUTE_TO_HOLDERS">
                          Distribute to holders
                        </SelectItem>
                        <SelectItem value="BUYBACK_AND_BURN">
                          Buyback &amp; burn
                        </SelectItem>
                        <SelectItem value="BURN_LAUNCH_TOKEN_FEES">
                          Burn token fees
                        </SelectItem>
                        <SelectItem value="DIRECT_PAYOUT">
                          Direct payout
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={methods.control}
                name="liquidityMode"
                render={({ field }) => {
                  const isMoonMode = field.value === 'MOON'

                  return (
                    <div
                      className={classNames(
                        'rounded-xl border p-4 transition-colors',
                        isMoonMode
                          ? 'border-pink/50 bg-pink/[0.07]'
                          : 'border-accent bg-muted',
                      )}
                    >
                      <div className="flex items-start gap-4">
                        <div
                          className={classNames(
                            'grid h-12 w-12 shrink-0 place-items-center rounded-full border border-dashed transition-colors',
                            isMoonMode
                              ? 'border-pink/40 bg-pink/10 text-pink'
                              : 'border-accent bg-muted text-muted-foreground',
                          )}
                        >
                          <Rocket className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-semibold text-primary">
                              Moon mode
                            </h3>
                            <span
                              className={classNames(
                                'rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
                                isMoonMode
                                  ? 'bg-pink/15 text-pink'
                                  : 'bg-accent text-muted-foreground',
                              )}
                            >
                              {isMoonMode ? 'Active' : 'Standard mode'}
                            </span>
                          </div>
                          <p className="mt-1 text-sm leading-5 text-muted-foreground">
                            Enhanced moon mechanics tek. Turn this off to use
                            Standard mode.
                          </p>
                        </div>
                        <Switch
                          ref={field.ref}
                          name={field.name}
                          checked={isMoonMode}
                          onBlur={field.onBlur}
                          onCheckedChange={(checked) =>
                            field.onChange(checked ? 'MOON' : 'STANDARD')
                          }
                          aria-label="Enable Moon mode"
                          className="mt-0.5 data-[state=checked]:!bg-pink"
                        />
                      </div>
                    </div>
                  )
                }}
              />
            </div>
          </div>
        </LaunchpadCard>

        <LaunchpadCard className="p-5 sm:p-7" fullWidth>
          <div>
            <div className="grid items-start gap-6 md:grid-cols-2">
              <div>
                <h2 className="text-base font-semibold text-primary">
                  Project details
                </h2>
                <p className="mt-1 text-sm leading-5 text-muted-foreground">
                  This metadata can be edited later by the current creator
                  wallet.
                </p>
              </div>
              <LaunchpadLogoInput
                id="launch-logo"
                prompt="Choose a token logo"
                value={logo}
                onChange={onLogoChange}
                onProcessingChange={onLogoProcessingChange}
              />
            </div>
            <div className="mt-5">
              <FormField
                control={methods.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <textarea
                        {...field}
                        rows={4}
                        placeholder="Tell traders what your token is about…"
                        className="w-full resize-none rounded-lg border border-accent bg-muted px-3 py-2 text-sm text-primary outline-none transition focus:border-pink"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
            <div className="mt-5 grid gap-5 sm:grid-cols-3">
              {(
                [
                  ['homepage', 'Website', 'https://example.com'],
                  ['x', 'X profile', 'https://x.com/project'],
                  ['telegram', 'Telegram', 'https://t.me/project'],
                ] as const
              ).map(([name, label, placeholder]) => (
                <FormField
                  key={name}
                  control={methods.control}
                  name={name}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{label}</FormLabel>
                      <FormControl>
                        <TextField
                          type="text"
                          placeholder={placeholder}
                          className="!bg-muted !text-primary"
                          {...field}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              ))}
            </div>
          </div>
        </LaunchpadCard>
      </div>

      <CreateLaunchPreview
        name={values.name}
        symbol={values.symbol}
        liquidityMode={values.liquidityMode}
        feeDisposition={values.feeDisposition}
        previewImageUrl={previewImageUrl}
        onContinue={onContinue}
      />
    </div>
  )
}
