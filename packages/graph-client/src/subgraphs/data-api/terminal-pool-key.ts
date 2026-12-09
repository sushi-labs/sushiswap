declare const terminalPoolKeyBrand: unique symbol

/** A validated Terminal pool identity returned by Data API or parsed from a route. */
export type TerminalPoolKey = string & { readonly [terminalPoolKeyBrand]: true }
