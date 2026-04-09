import * as React from "react";

import { cn } from "@/lib/utils";
import { controlBase, controlDisabled, controlInteractive } from "./ui-styles";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex min-h-[120px] w-full rounded-2xl px-3 py-2 text-sm resize-none placeholder:text-muted-foreground/62 aria-invalid:border-destructive/60 aria-invalid:ring-1 aria-invalid:ring-destructive/20 scroll-mt-24",
        controlBase,
        controlInteractive,
        controlDisabled,
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
