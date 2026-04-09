import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";

import { cn } from "@/lib/utils";
import { buttonBase } from "./ui-styles";

const buttonVariants = cva(
  buttonBase,
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-b from-primary to-primary/92 text-primary-foreground hover:to-primary/86 active:scale-[0.987] shadow-[0_14px_28px_-18px_rgba(37,99,235,0.42),0_1px_0_rgba(255,255,255,0.28)_inset] ring-1 ring-white/15 dark:shadow-[0_14px_30px_-20px_rgba(2,6,23,0.7),0_1px_0_rgba(255,255,255,0.1)_inset] dark:hover:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_16px_32px_-24px_rgba(148,163,184,0.32)]",
        outline:
          "border border-border/80 bg-background/90 hover:bg-secondary/72 hover:border-border transition-all duration-200 aria-expanded:bg-secondary aria-expanded:text-foreground shadow-[0_10px_22px_-18px_rgba(15,23,42,0.2)] dark:bg-card/84 dark:hover:bg-card dark:border-border/85 dark:backdrop-blur-sm dark:shadow-[0_12px_24px_-20px_rgba(0,0,0,0.5)] dark:hover:shadow-[0_0_0_1px_rgba(255,255,255,0.07),0_14px_28px_-22px_rgba(148,163,184,0.22)] active:scale-[0.98]",
        secondary:
          "bg-secondary/78 text-secondary-foreground hover:bg-secondary aria-expanded:bg-secondary aria-expanded:text-secondary-foreground shadow-[0_10px_22px_-18px_rgba(15,23,42,0.16)] dark:bg-secondary/92 dark:shadow-[0_12px_24px_-20px_rgba(0,0,0,0.48)] dark:hover:bg-secondary dark:hover:shadow-[0_0_0_1px_rgba(255,255,255,0.06),0_14px_26px_-22px_rgba(148,163,184,0.2)] active:scale-[0.98]",
        ghost:
          "hover:bg-secondary/70 hover:text-foreground aria-expanded:bg-secondary/60 aria-expanded:text-foreground transition-colors active:scale-[0.98]",
        destructive:
          "bg-destructive/12 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 active:scale-[0.98]",
        link: "text-primary underline-offset-4 hover:underline active:opacity-70",
      },
      size: {
        default:
          "h-10 gap-2 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        xs: "h-8 gap-1 rounded-lg px-3 text-xs has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-9 gap-1.5 rounded-xl px-3 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-12 gap-2 px-6 rounded-2xl has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4",
        icon: "size-10 rounded-2xl",
        "icon-xs": "size-8 rounded-xl [&_svg:not([class*='size-'])]:size-4",
        "icon-sm": "size-9 rounded-xl",
        "icon-lg": "size-12 rounded-2xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
