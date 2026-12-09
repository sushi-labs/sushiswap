/** Terminal tab bars underline the active tab in the text color, not pink. */
export const terminalTabList = '!w-auto !border-b-0 after:!bg-primary'
export const terminalTabTrigger = 'data-[state=active]:!border-b-primary'

/** Keep live tape rows dense without overriding the virtual table's spacer heights. */
export const denseTable = '[&_td:not([colspan])]:!h-9 [&_td]:!text-xs'
