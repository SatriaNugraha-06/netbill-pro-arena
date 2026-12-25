import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-semibold transition-all disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-ring/60 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          'bg-gradient-to-br from-[#06b6d4] to-[#0284c7] text-white shadow-[0_4px_14px_rgba(6,182,212,0.25)] hover:brightness-110',
        success:
          'bg-gradient-to-br from-[#10b981] to-[#059669] text-white hover:brightness-110',
        destructive:
          'bg-[#ef4444]/16 border border-[#ef4444]/45 text-[#fca5a5] hover:bg-[#ef4444] hover:text-white',
        outline:
          'border border-[#2d4069] bg-[#151f36] text-[#f1f5f9] hover:bg-[#1c2947]',
        secondary:
          'border border-[#2d4069] bg-[#151f36] text-[#f1f5f9] hover:bg-[#1c2947]',
        ghost:
          'text-[#94a3b8] hover:bg-[#151f36] hover:text-[#f1f5f9]',
        link:
          'text-[#06b6d4] underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 rounded-md px-3 text-xs',
        xs: 'h-7 rounded-md px-2.5 text-xs',
        lg: 'h-10 rounded-md px-6',
        icon: 'size-8',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : 'button';

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
