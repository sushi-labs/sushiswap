import { cva } from 'class-variance-authority'

const textFieldVariants = cva(
  'truncate appearance-none black:text-primary placeholder:text-muted-foreground black:bg-muted black:placeholder:text-[#A9A9A9] w-full !ring-0 !outline-none',
  {
    variants: {
      size: {
        sm: 'min-h-[36px] h-[36px] py-1',
        default: 'min-h-[40px] h-[40px] py-2',
      },
      variant: {
        default:
          'border-0 flex items-center px-3 font-medium block bg-secondary group-hover:bg-muted group-focus:bg-accent',
        ghost:
          'border-0 flex items-center px-3 font-medium block bg-transparent group-hover:bg-muted group-focus:bg-accent',
        naked: 'border-0 bg-transparent',
        outline:
          'bg-secondary flex items-center px-3 font-medium block border border-accent group-hover:border-black/20 group-focus:border-black/30 hover:border-black/30 focus-within:border-black/30 dark:group-hover:border-white/20 dark:group-focus:border-white/30 dark:hover:border-white/30 dark:focus-within:border-white/30',
      },
      appearance: {
        default: 'text-primary',
        perps: 'text-gray-900 dark:text-slate-50',
      },
      isError: {
        yes: 'bg-red/10 text-red',
        no: '',
      },
      hasIcon: {
        yes: 'pl-[40px]',
        no: '',
      },
      hasUnit: {
        yes: 'rounded-r-none !border-r-0',
        no: '',
      },
    },
    compoundVariants: [
      {
        appearance: 'default',
        variant: ['default', 'outline'],
        className: 'rounded-full',
      },
      {
        appearance: 'perps',
        variant: ['default', 'outline'],
        className: 'rounded-lg',
      },
    ],
    defaultVariants: {
      variant: 'default',
      appearance: 'default',
      hasIcon: 'no',
      hasUnit: 'no',
      size: 'default',
      isError: 'no',
    },
  },
)

export { textFieldVariants }
