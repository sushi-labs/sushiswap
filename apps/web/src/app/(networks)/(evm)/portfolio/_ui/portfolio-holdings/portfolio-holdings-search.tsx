import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { IconButton, TextField } from '@sushiswap/ui'
import { motion, useReducedMotion } from 'framer-motion'
import { type KeyboardEvent, type ReactElement, useId, useRef } from 'react'

export function PortfolioHoldingsSearch({
  isOpen,
  onOpenChange,
  value,
  onValueChange,
}: {
  isOpen: boolean
  onOpenChange(isOpen: boolean): void
  value: string
  onValueChange(value: string): void
}): ReactElement {
  const searchId = useId()
  const searchToggle = useRef<HTMLButtonElement>(null)
  const reduceMotion = useReducedMotion()

  function closeSearchAndRestoreFocus(): void {
    onOpenChange(false)
    onValueChange('')
    searchToggle.current?.focus({ preventScroll: true })
  }

  function handleSearchKeyDown(event: KeyboardEvent): void {
    if (isOpen && event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      closeSearchAndRestoreFocus()
    }
  }

  return (
    <motion.div
      initial={false}
      animate={{ width: isOpen ? 224 : 36 }}
      transition={{
        duration: reduceMotion ? 0 : 0.25,
        ease: 'easeInOut',
      }}
      className="flex h-9 min-w-0 items-center overflow-hidden rounded-full border border-accent bg-background focus-within:border-pink/60"
    >
      {isOpen && (
        <motion.div
          initial={{ opacity: reduceMotion ? 1 : 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reduceMotion ? 0 : 0.2 }}
          className="min-w-0 flex-1"
        >
          <TextField
            id={searchId}
            type="text"
            role="searchbox"
            size="sm"
            variant="naked"
            inputMode="search"
            aria-label="Filter tokens"
            placeholder="Search"
            className="pl-2.5 text-base sm:pl-3 sm:text-sm"
            value={value}
            onValueChange={onValueChange}
            onKeyDown={handleSearchKeyDown}
          />
        </motion.div>
      )}
      <IconButton
        ref={searchToggle}
        icon={isOpen ? XMarkIcon : MagnifyingGlassIcon}
        name={isOpen ? 'Close token search' : 'Search tokens'}
        variant="ghost"
        size="sm"
        className="!size-[34px] !min-h-[34px] !min-w-[34px] shrink-0"
        aria-expanded={isOpen}
        aria-controls={isOpen ? searchId : undefined}
        onClick={isOpen ? closeSearchAndRestoreFocus : () => onOpenChange(true)}
        onKeyDown={handleSearchKeyDown}
      />
    </motion.div>
  )
}
