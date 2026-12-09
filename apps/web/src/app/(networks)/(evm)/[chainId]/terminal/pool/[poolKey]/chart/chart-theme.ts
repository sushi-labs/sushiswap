import type {
  ChartingLibraryWidgetOptions,
  IChartingLibraryWidget,
} from 'public/trading-view/charting_library/charting_library'

/** The app's resolved theme colors, read from the CSS variables on `<html>`. */
interface ChartPalette {
  surface: string
  muted: string
  border: string
  text: string
  mutedText: string
  up: string
  down: string
}

function readPalette(): ChartPalette {
  const style = getComputedStyle(document.documentElement)
  const css = (name: string) => style.getPropertyValue(name).trim()
  // --green and --red hold space-separated channels for Tailwind alpha support.
  const channels = (name: string) => `rgb(${css(name).split(/\s+/).join(', ')})`
  return {
    surface: css('--secondary'),
    muted: css('--muted'),
    border: css('--accent'),
    text: css('--color'),
    mutedText: css('--muted-foreground'),
    up: channels('--green'),
    down: channels('--red'),
  }
}

/** Widget options that paint the chart with the surrounding card's colors. */
export function chartThemeOptions(): Pick<
  ChartingLibraryWidgetOptions,
  'toolbar_bg' | 'loading_screen' | 'overrides' | 'studies_overrides'
> & { palette: ChartPalette } {
  const palette = readPalette()
  return {
    palette,
    toolbar_bg: palette.surface,
    loading_screen: {
      backgroundColor: palette.surface,
      foregroundColor: palette.mutedText,
    },
    overrides: {
      'paneProperties.background': palette.surface,
      'paneProperties.backgroundType': 'solid',
      'paneProperties.vertGridProperties.color': palette.muted,
      'paneProperties.horzGridProperties.color': palette.muted,
      'paneProperties.separatorColor': palette.border,
      'paneProperties.crossHairProperties.color': palette.mutedText,
      'scalesProperties.textColor': palette.mutedText,
      'scalesProperties.lineColor': palette.border,
      'mainSeriesProperties.candleStyle.upColor': palette.up,
      'mainSeriesProperties.candleStyle.downColor': palette.down,
      'mainSeriesProperties.candleStyle.borderUpColor': palette.up,
      'mainSeriesProperties.candleStyle.borderDownColor': palette.down,
      'mainSeriesProperties.candleStyle.wickUpColor': palette.up,
      'mainSeriesProperties.candleStyle.wickDownColor': palette.down,
    },
    studies_overrides: {
      'volume.volume.color.0': palette.down,
      'volume.volume.color.1': palette.up,
      'volume.volume.transparency': 60,
    },
  }
}

/** Toolbar and popup chrome can only be themed once the widget has loaded. */
export function applyChromeTheme(
  chart: IChartingLibraryWidget,
  palette: ChartPalette,
) {
  const properties: Record<string, string> = {
    '--tv-color-platform-background': palette.surface,
    '--tv-color-pane-background': palette.surface,
    '--tv-color-toolbar-button-text': palette.mutedText,
    '--tv-color-toolbar-button-text-hover': palette.text,
    '--tv-color-toolbar-button-text-active': palette.text,
    '--tv-color-toolbar-button-text-active-hover': palette.text,
    '--tv-color-toolbar-button-background-hover': palette.muted,
    '--tv-color-toolbar-button-background-expanded': palette.muted,
    '--tv-color-toolbar-button-background-clicked': palette.border,
    '--tv-color-toolbar-toggle-button-background-active': palette.muted,
    '--tv-color-toolbar-toggle-button-background-active-hover': palette.border,
    '--tv-color-toolbar-divider-background': palette.border,
    '--tv-color-popup-background': palette.surface,
    '--tv-color-popup-element-text': palette.text,
    '--tv-color-popup-element-text-hover': palette.text,
    '--tv-color-popup-element-background-hover': palette.muted,
    '--tv-color-popup-element-divider-background': palette.border,
    '--tv-color-scrollbar-thumb-background': palette.border,
  }
  for (const [name, value] of Object.entries(properties))
    chart.setCSSCustomProperty(name, value)
}
