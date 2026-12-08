// Toggle.stories.ts|tsx

import type { Meta, StoryObj } from '@storybook/react'
import { Toggle, ToggleGroup, type ToggleProps } from '@sushiswap/ui'
import * as React from 'react'

import { ViewGroup } from '../components/view'

const variants = ['default', 'outline', 'rounded', 'ghost'] as const
const sizes: ToggleProps['size'][] = ['xs', 'sm', 'default', 'lg']

const meta = {
  title: 'Primitives/Toggle',
  component: Toggle,
  argTypes: {
    variant: {
      options: variants,
      control: { type: 'select' },
    },
    size: {
      options: sizes,
      control: { type: 'select' },
    },
    pressed: {
      options: [true, false],
      control: { type: 'boolean' },
    },
  },
  parameters: {
    docs: {
      page: null,
    },
    controls: { expanded: true },
  },
} satisfies Meta<typeof Toggle>

export default meta
type Story = StoryObj<typeof Toggle>

export const Default = {
  args: {
    children: 'Toggle',
  },
} satisfies Story

export const Sizes = (args: ToggleProps) => {
  const items = sizes.map((size) => (
    <React.Fragment key={size}>
      <Toggle {...args} key={size} size={size}>
        Size {size}
      </Toggle>
    </React.Fragment>
  ))

  return <ViewGroup direction="row">{items}</ViewGroup>
}

export const Variants = (args: ToggleProps) => {
  const items = variants.map((variant) => (
    <React.Fragment key={variant}>
      <Toggle {...args} key={variant} variant={variant}>
        Variant {variant}
      </Toggle>
    </React.Fragment>
  ))

  return <ViewGroup direction="row">{items}</ViewGroup>
}

function ExampleToggleGroup({
  variant,
}: Pick<ToggleProps, 'variant'>): React.ReactElement {
  const labels =
    variant === 'ghost'
      ? ['1W', '1M', '3M', 'All']
      : ['Explore', 'My Positions']
  const [selected, setSelected] = React.useState(
    variant === 'ghost' ? 'All' : 'Explore',
  )

  return (
    <ToggleGroup
      aria-label={`${variant} toggles`}
      role="group"
      variant={variant === 'outline' ? 'default' : variant}
    >
      {labels.map((label) => (
        <Toggle
          key={label}
          variant={variant}
          pressed={selected === label}
          onPressedChange={() => setSelected(label)}
        >
          {label}
        </Toggle>
      ))}
    </ToggleGroup>
  )
}

export const SlidingGroups = {
  render: () => (
    <ViewGroup>
      {variants.map((variant) => (
        <ExampleToggleGroup key={variant} variant={variant} />
      ))}
    </ViewGroup>
  ),
} satisfies Story

export const GhostGroup = {
  render: () => <ExampleToggleGroup variant="ghost" />,
} satisfies Story
