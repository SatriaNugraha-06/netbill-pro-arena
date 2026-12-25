import * as React from 'react';
import { cn } from '@/lib/utils';

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'flex h-10 w-full rounded-md border border-[#2d4069] bg-[#070b14] px-3 py-2 text-sm text-[#f1f5f9] placeholder:text-[#64748b] transition-colors outline-none focus:border-[#06b6d4] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  );
}

export { Input };
