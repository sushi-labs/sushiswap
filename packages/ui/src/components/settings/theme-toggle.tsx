import {
  ComputerDesktopIcon,
  MoonIcon,
  SunIcon,
} from '@heroicons/react/24/outline'
import { useTheme } from 'next-themes'
import { Button } from '../button'
import { Toggle, ToggleGroup } from '../toggle'

const THEME_ICONS = {
  system: <ComputerDesktopIcon width={20} height={20} />,
  light: <SunIcon width={20} height={20} />,
  dark: <MoonIcon width={18} height={18} />,
}

export const ThemeToggle = ({
  toggleType,
}: {
  toggleType: 'row' | 'single'
}) => {
  const { theme: storedTheme, setTheme } = useTheme()
  const theme =
    storedTheme === 'light' || storedTheme === 'dark' ? storedTheme : 'system'

  if (toggleType === 'single')
    return (
      <Button
        size="sm"
        variant="outline"
        className="!w-9 !p-0 !bg-secondary hover:!bg-muted"
        aria-label="Toggle theme"
        onClick={() =>
          setTheme(
            theme === 'system'
              ? 'light'
              : theme === 'light'
                ? 'dark'
                : 'system',
          )
        }
      >
        {THEME_ICONS[theme]}
      </Button>
    )
  return (
    <ToggleGroup>
      {Object.entries(THEME_ICONS).map(([k, v]) => (
        <Toggle
          size="xs"
          pressed={k === theme}
          onClick={() => setTheme(k)}
          key={k}
        >
          {v}
        </Toggle>
      ))}
    </ToggleGroup>
  )
}
