import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-xs font-semibold w-fit whitespace-nowrap shrink-0 gap-1.5 transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-[#06b6d4] text-[#03151e]',
        secondary: 'border-[#2d4069] bg-[#151f36] text-[#f1f5f9]',
        destructive: 'border-[#ef4444]/40 bg-[#ef4444]/20 text-[#fca5a5]',
        outline: 'border-[#22304f] text-[#94a3b8]',
        regular: 'border-[#06b6d4]/35 bg-[#06b6d4]/15 text-[#06b6d4]',
        vip: 'border-[#a855f7]/45 bg-[#a855f7]/18 text-[#d8b4fe]',
        idle: 'border-transparent bg-[#10b981]/14 text-[#10b981] rounded-full',
        active: 'border-transparent bg-[#06b6d4]/16 text-[#06b6d4] rounded-full',
        warning: 'border-transparent bg-[#ef4444]/22 text-[#fca5a5] rounded-full',
        paused: 'border-transparent bg-[#f59e0b]/20 text-[#fcd34d] rounded-full',
        maintenance: 'border-transparent bg-[#94a3b8]/15 text-[#94a3b8] rounded-full',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
