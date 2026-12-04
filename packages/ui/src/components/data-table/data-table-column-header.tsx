'use client'

import {
  CaretDownIcon,
  CaretSortIcon,
  CaretUpIcon,
} from '@radix-ui/react-icons'
import { flexRender, type Header } from '@tanstack/react-table'
import classNames from 'classnames'
import { useCallback, useMemo } from 'react'
import { Button } from '../button'
import type { TableVariant } from '../table'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../tooltip'

type DataTableColumnHeaderProps<TData, TValue> = Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'title'
> & {
  appearance?: TableVariant
  header: Header<TData, TValue>
}

export function DataTableColumnHeader<TData, TValue>({
  appearance,
  header,
}: DataTableColumnHeaderProps<TData, TValue>) {
  const onClick = useCallback(() => {
    if (header.column.getIsSorted() === false) {
      // desc
      header.column.toggleSorting(true)
    }

    if (header.column.getIsSorted() === 'desc') {
      // asc
      header.column.toggleSorting(false)
    }

    if (header.column.getIsSorted() === 'asc') {
      // clear
      header.column.clearSorting()
    }
  }, [header.column])

  const className = header?.column.columnDef?.meta?.header?.className
  const description = header.column.columnDef?.meta?.header?.description

  const Title = useMemo(() => {
    const title = header.column.columnDef.header

    if (typeof title === 'string') {
      if (description) {
        return (
          <span className="underline decoration-dotted underline-offset-2">
            {title}
          </span>
        )
      } else {
        return <span>{title}</span>
      }
    }

    return flexRender(title, header.getContext())
  }, [header, description])

  if (!header.column.getCanSort()) {
    return (
      <div className={className}>
        {description ? (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>{Title}</TooltipTrigger>
              <TooltipContent>{description}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : (
          <div>{Title}</div>
        )}
      </div>
    )
  }

  return (
    <div className={classNames('flex items-center', className)}>
      {description ? (
        <Button
          appearance={appearance}
          onClick={onClick}
          variant="ghost"
          size="xs"
        >
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex flex-row gap-2 ui-items-center">
                  {Title}
                  {header.column.getIsSorted() === 'desc' ? (
                    <CaretDownIcon className="ml-2 h-4 w-4" />
                  ) : header.column.getIsSorted() === 'asc' ? (
                    <CaretUpIcon className="ml-2 h-4 w-4" />
                  ) : (
                    <CaretSortIcon className="ml-2 h-4 w-4" />
                  )}
                </div>
              </TooltipTrigger>
              <TooltipContent>{description}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </Button>
      ) : (
        <Button
          appearance={appearance}
          onClick={onClick}
          variant="ghost"
          size="xs"
          className="!gap-0"
        >
          {Title}
          {header.column.getIsSorted() === 'desc' ? (
            <CaretDownIcon className="ml-2 h-4 w-4" />
          ) : header.column.getIsSorted() === 'asc' ? (
            <CaretUpIcon className="ml-2 h-4 w-4" />
          ) : (
            <CaretSortIcon className="ml-2 h-4 w-4" />
          )}
        </Button>
      )}
    </div>
  )
}
