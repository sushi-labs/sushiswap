/** @vitest-environment jsdom */

import { act, type ReactElement, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { V4FeeConfig } from 'src/lib/pool/v4/v4-pool-creation'
import { SushiSwapV3FeeAmount, TICK_SPACINGS } from 'sushi/evm'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { SelectV4PoolConfigWidget } from './select-v4-pool-config-widget'

const preset: V4FeeConfig = {
  fee: SushiSwapV3FeeAmount.MEDIUM,
  tickSpacing: TICK_SPACINGS[SushiSwapV3FeeAmount.MEDIUM],
}

let container: HTMLDivElement
let root: Root

function Fixture({
  initialConfig,
}: {
  initialConfig: V4FeeConfig | undefined
}): ReactElement {
  const [config, setConfig] = useState(initialConfig)
  return (
    <>
      <SelectV4PoolConfigWidget
        config={config}
        setConfig={setConfig}
        disabled={false}
      />
      <output data-fee={config?.fee} data-spacing={config?.tickSpacing} />
    </>
  )
}

function getInput(id: string): HTMLInputElement | null {
  return container.querySelector<HTMLInputElement>(`[testdata-id="${id}"]`)
}

function enterValue(id: string, value: string): void {
  const input = getInput(id)
  if (!input) throw new Error(`Missing ${id}`)
  act(() => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value',
    )?.set?.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

function getCustomButton(): HTMLButtonElement {
  const button = container.querySelector<HTMLButtonElement>(
    '[testdata-id="fee-option-custom"]',
  )
  if (!button) throw new Error('Missing Custom fee option')
  return button
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.unstubAllGlobals()
})

it('keeps custom fields visible through incomplete edits and inputs matching a preset', () => {
  act(() => root.render(<Fixture initialConfig={preset} />))
  const presetButton = container.querySelector<HTMLButtonElement>(
    `[testdata-id="fee-option-${preset.fee}"]`,
  )
  const output = container.querySelector('output')
  const customButton = getCustomButton()
  expect(customButton.textContent).toContain('Custom')
  expect(presetButton?.getAttribute('aria-pressed')).toBe('true')
  expect(getInput('custom-fee-input')).toBeNull()
  expect(getInput('custom-tick-spacing-input')).toBeNull()

  act(() => customButton.click())
  expect(customButton.getAttribute('aria-pressed')).toBe('true')
  expect(presetButton?.getAttribute('aria-pressed')).toBe('false')
  expect(getInput('custom-fee-input')?.labels?.item(0)?.textContent).toBe(
    'Swap fee',
  )
  expect(
    getInput('custom-tick-spacing-input')?.labels?.item(0)?.textContent,
  ).toBe('Tick spacing')
  enterValue('custom-fee-input', '')
  enterValue('custom-tick-spacing-input', '')
  expect(output?.dataset.fee).toBeUndefined()
  expect(getInput('custom-fee-input')?.value).toBe('')
  expect(getInput('custom-tick-spacing-input')?.value).toBe('')

  enterValue('custom-fee-input', String(preset.fee / 10_000))
  enterValue('custom-tick-spacing-input', '0')
  expect(output?.dataset.fee).toBeUndefined()

  enterValue('custom-tick-spacing-input', String(preset.tickSpacing))
  expect(output?.dataset).toMatchObject({
    fee: String(preset.fee),
    spacing: String(preset.tickSpacing),
  })
  expect(customButton.getAttribute('aria-pressed')).toBe('true')
  expect(presetButton?.getAttribute('aria-pressed')).toBe('false')

  act(() => presetButton?.click())
  expect(presetButton?.getAttribute('aria-pressed')).toBe('true')
  expect(getInput('custom-fee-input')).toBeNull()
  expect(getInput('custom-tick-spacing-input')).toBeNull()
})

it('shows an ETH price example when the tick spacing information is opened', async () => {
  act(() => root.render(<Fixture initialConfig={preset} />))
  act(() => getCustomButton().click())
  const infoButton = container.querySelector<HTMLButtonElement>(
    'button[aria-label="About tick spacing"]',
  )
  if (!infoButton) throw new Error('Missing tick spacing information button')
  const exampleSelector = '[role="dialog"][aria-label="Tick spacing example"]'
  expect(infoButton.getAttribute('aria-expanded')).toBe('false')
  expect(document.body.querySelector(exampleSelector)).toBeNull()

  await act(async () => infoButton.click())

  expect(infoButton.getAttribute('aria-expanded')).toBe('true')
  const example = document.body.querySelector(exampleSelector)
  expect(example?.textContent).toContain('1,982.32 USDC per ETH')
  expect(
    Array.from(example?.querySelectorAll('tbody tr') ?? [], (row) =>
      Array.from(row.children, (cell) => cell.textContent),
    ),
  ).toEqual([
    ['10 ticks', '1,984.30', '0.10%'],
    ['60 ticks', '1,994.25', '0.60%'],
    ['200 ticks', '2,022.36', '2.02%'],
  ])
})

it('shows the custom values when the form opens with a non-preset configuration', () => {
  act(() =>
    root.render(<Fixture initialConfig={{ fee: 1_275, tickSpacing: 25 }} />),
  )

  expect(getCustomButton().getAttribute('aria-pressed')).toBe('true')
  expect(getInput('custom-fee-input')?.value).toBe('0.1275')
  expect(getInput('custom-tick-spacing-input')?.value).toBe('25')
})
