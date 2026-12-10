import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Kbd({ className, ...props }: ComponentProps<"kbd">) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        "inline-flex min-w-[1.25rem] items-center justify-center rounded border border-current/35 bg-current/5 px-1 py-0.5 font-mono text-[0.68rem] font-semibold leading-none whitespace-nowrap",
        className,
      )}
      {...props}
    />
  );
}
