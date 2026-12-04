import classNames from 'classnames'
import Link from 'next/link'
import * as React from 'react'

export type TableVariant = 'default' | 'perps'

const Table = React.forwardRef<
  HTMLTableElement,
  React.HTMLAttributes<HTMLTableElement> & { hideScrollbar?: boolean }
>(({ className, hideScrollbar, ...props }, ref) => (
  <div
    className={classNames(
      'w-full overflow-auto',
      hideScrollbar ? 'hide-scrollbar' : '',
    )}
  >
    <table
      ref={ref}
      className={classNames('w-full caption-bottom text-sm', className)}
      {...props}
    />
  </div>
))
Table.displayName = 'Table'

const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <thead
    ref={ref}
    className={classNames('[&_tr]:border-b', className)}
    {...props}
  />
))
TableHeader.displayName = 'TableHeader'

const TableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tbody
    ref={ref}
    className={classNames('[&_tr:last-child]:border-0', className)}
    {...props}
  />
))
TableBody.displayName = 'TableBody'

const TableFooter = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tfoot
    ref={ref}
    className={classNames(
      'bg-primary font-medium text-primary-foreground',
      className,
    )}
    {...props}
  />
))
TableFooter.displayName = 'TableFooter'

const TableRow = React.forwardRef<
  HTMLTableRowElement,
  React.HTMLAttributes<HTMLTableRowElement> & { variant?: TableVariant }
>(({ className, variant, ...props }, ref) => (
  <tr
    ref={ref}
    className={classNames(
      'border-b black:border-white/[0.1] transition-colors hover:bg-secondary black:hover:bg-background hover:bg-opacity-50 data-[state=selected]:bg-secondary black:data-[state=selected]:bg-background',
      variant === 'perps' ? 'border-secondary' : 'border-accent',
      className,
    )}
    {...props}
  />
))
TableRow.displayName = 'TableRow'

const TableHead = React.forwardRef<
  HTMLTableCellElement,
  React.ThHTMLAttributes<HTMLTableCellElement> & { variant?: TableVariant }
>(({ className, variant, ...props }, ref) => (
  <th
    ref={ref}
    className={classNames(
      'px-2 whitespace-nowrap text-left align-middle text-xs text-muted-foreground [&:has([role=checkbox])]:pr-0',
      variant === 'perps' ? 'h-12 font-semibold' : 'h-10 font-medium',
      className,
    )}
    {...props}
  />
))
TableHead.displayName = 'TableHead'

const TableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement> & { variant?: TableVariant }
>(({ className, variant, ...props }, ref) => (
  <td
    ref={ref}
    className={classNames(
      'relative text-sm font-medium align-middle [&:has([role=checkbox])]:pr-0',
      variant === 'perps' ? 'h-[76px] p-4' : 'h-[42px] px-4',
      className,
    )}
    {...props}
  />
))
TableCell.displayName = 'TableCell'

interface TableCellAsLinkProps
  extends React.TdHTMLAttributes<HTMLTableCellElement> {
  href: string
  external: boolean
}

const TableCellAsLink = React.forwardRef<
  HTMLTableCellElement,
  TableCellAsLinkProps
>(({ external, className, children, href, ...props }, ref) => (
  <td className="!p-0 h-[76px]" ref={ref} {...props}>
    <Link
      shallow={true}
      href={href}
      target={external ? '_blank' : '_self'}
      className={classNames(
        'flex items-center text-sm font-medium p-4 align-middle [&:has([role=checkbox])]:pr-0',
        className,
      )}
    >
      {children}
    </Link>
  </td>
))
TableCellAsLink.displayName = 'TableCellAsLink'

const TableCaption = React.forwardRef<
  HTMLTableCaptionElement,
  React.HTMLAttributes<HTMLTableCaptionElement>
>(({ className, ...props }, ref) => (
  <caption
    ref={ref}
    className={classNames('mt-4 text-sm text-muted-foreground', className)}
    {...props}
  />
))
TableCaption.displayName = 'TableCaption'

export {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableCellAsLink,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
}
