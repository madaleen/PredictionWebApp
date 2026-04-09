import * as React from "react";

import { cn } from "@/lib/utils";
import { controlBase, controlDisabled, controlInteractive } from "./ui-styles";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 rounded-xl px-3 py-2 text-sm placeholder:text-muted-foreground/62 file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-xs file:font-medium file:text-foreground aria-invalid:border-destructive/60 aria-invalid:ring-1 aria-invalid:ring-destructive/20 scroll-mt-24",
        controlBase,
        controlInteractive,
        controlDisabled,
        className,
      )}
      {...props}
    />
  );
}

export { Input };
